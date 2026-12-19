import { createSign } from "node:crypto";
import type { ExternalProviderStatus } from "./provider-types.js";

export type SearchConsolePeriod = "24h" | "7d" | "30d";

export interface SearchQueryMetric {
  query: string;
  clicks: number;
  impressions: number;
  ctr: string;
  position: number;
}

export interface SearchPageMetric {
  page: string;
  clicks: number;
  impressions: number;
  ctr: string;
  position: number;
}

export interface SearchCountryMetric {
  country: string;
  clicks: number;
  impressions: number;
}

export interface SearchDeviceMetric {
  device: string;
  clicks: number;
  impressions: number;
}

export interface QueryPagePairMetric {
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  ctr: string;
  position: number;
}

export interface DataFreshnessInfo {
  sourceType: "GSC_API_SEARCH_ANALYTICS" | "GSC_API_URL_INSPECTION" | "GSC_API_SITEMAPS" | "IMPORTED_COVERAGE_REPORT";
  sourceLabel: string;
  observedAt: string | null;
  ageDays: number | null;
  isStale: boolean;
  freshnessStatus: "FRESH" | "AGING" | "STALE" | "UNAVAILABLE";
  freshnessLabel: string;
}

export interface UrlInspectionMetric {
  url: string;
  path: string;
  label: string;
  verdict: string;
  coverageState: string;
  indexingState: string;
  lastCrawlTime: string | null;
  googleCanonical: string | null;
  userCanonical: string | null;
  pageFetchState: string;
  robotsTxtState: string;
  crawledAs: string | null;
  inspectedAt: string;
  statusCode?: number;
  error?: string;
}

export interface GscSitemapMetric {
  path: string;
  lastSubmitted: string | null;
  lastDownloaded: string | null;
  isPending: boolean;
  warnings: number;
  errors: number;
  submittedUrls: number | null;
}

export const MAX_INSPECTION_URLS_PER_RUN = 10;
export const GSC_ANALYTICS_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const GSC_INSPECTION_CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes
/** Failed / partial results are cached briefly so repeated admin page loads do not hammer a failing API. */
export const GSC_FAILURE_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes
/** After a full HTTP 429, no further requests are sent for this long (quota protection). */
export const GSC_RATE_LIMIT_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

/*
 * Synchronisation model (documented in docs/TECHNICAL_SEO_AUDIT_2026_12.md):
 * there is NO scheduled/cron sync. Google Search Console is queried on demand
 * when an authenticated admin loads /seo or calls /api/search-console. Results
 * are held in this per-process, in-memory cache (successful results for the
 * TTLs above, failures for GSC_FAILURE_CACHE_TTL_MS), concurrent identical
 * requests share one in-flight promise, and a full 429 opens a cooldown during
 * which no request is sent. The cache is per serverless instance, so a cold
 * start may issue a fresh request.
 */
const gscAnalyticsCache = new Map<string, { expiresAt: number; value: AdminGoogleSearchOverview }>();
const gscInspectionCache = new Map<string, { expiresAt: number; value: AdminGscIndexMonitoring }>();
const gscInFlight = new Map<string, Promise<unknown>>();
const gscCooldownUntil = new Map<"analytics" | "inspection", number>();

export function clearGscApiCache(): void {
  gscAnalyticsCache.clear();
  gscInspectionCache.clear();
  gscInFlight.clear();
  gscCooldownUntil.clear();
}

function cacheTtlFor(status: ExternalProviderStatus, successTtl: number): number {
  return status === "CONNECTED" ? successTtl : GSC_FAILURE_CACHE_TTL_MS;
}

function dedupe<T>(key: string, run: () => Promise<T>): Promise<T> {
  const existing = gscInFlight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const p = run().finally(() => gscInFlight.delete(key));
  gscInFlight.set(key, p);
  return p;
}

export interface AdminGscIndexMonitoring {
  provider: "Google Search Console URL Inspection API";
  propertyUrl: string;
  status: ExternalProviderStatus;
  statusLabel: string;
  isConfigured: boolean;
  isConnected: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  inspections: UrlInspectionMetric[];
  sitemaps: GscSitemapMetric[];
  freshness: DataFreshnessInfo;
  lastUpdated: string;
}

export const PRIORITY_INSPECTION_URLS: Array<{ path: string; label: string }> = [
  { path: "/", label: "Homepage" },
  { path: "/calculators/personal-loan-calculator", label: "Personal Loan Calculator" },
  { path: "/calculators/pcp-finance-calculator", label: "PCP Finance Calculator" },
  { path: "/calculators/fuel-cost-calculator", label: "Fuel Cost Calculator" },
  { path: "/calculators/retirement-income-calculator", label: "Retirement Income Calculator" },
  { path: "/calculators/uk-income-tax-calculator", label: "UK Income Tax Calculator" },
  { path: "/calculators/uk-mortgage-calculator", label: "UK Mortgage Calculator" },
  { path: "/calculators/stamp-duty-calculator", label: "Stamp Duty Calculator" },
];

export function evaluateDataFreshness(
  observedAt: string | null | undefined,
  sourceType: DataFreshnessInfo["sourceType"],
  staleAfterDays: number = 7,
  now: Date = new Date()
): DataFreshnessInfo {
  const sourceLabel =
    sourceType === "GSC_API_SEARCH_ANALYTICS"
      ? "GSC Search Analytics API"
      : sourceType === "GSC_API_URL_INSPECTION"
      ? "GSC URL Inspection API"
      : sourceType === "GSC_API_SITEMAPS"
      ? "GSC Sitemaps API"
      : "Imported GSC Coverage Report";

  if (!observedAt || observedAt === "Not available") {
    return {
      sourceType,
      sourceLabel,
      observedAt: null,
      ageDays: null,
      isStale: true,
      freshnessStatus: "UNAVAILABLE",
      freshnessLabel: "No live timestamp available",
    };
  }

  const parsed = new Date(observedAt);
  if (Number.isNaN(parsed.getTime())) {
    return {
      sourceType,
      sourceLabel,
      observedAt,
      ageDays: null,
      isStale: true,
      freshnessStatus: "UNAVAILABLE",
      freshnessLabel: "Unparseable timestamp",
    };
  }

  const ageMs = Math.max(0, now.getTime() - parsed.getTime());
  const ageDays = Math.floor(ageMs / (1000 * 60 * 60 * 24));
  const isStale = ageDays > staleAfterDays;
  const agingThreshold = Math.max(1, Math.floor(staleAfterDays / 2));

  const freshnessStatus: DataFreshnessInfo["freshnessStatus"] = isStale
    ? "STALE"
    : ageDays > agingThreshold
    ? "AGING"
    : "FRESH";

  const freshnessLabel =
    ageDays === 0
      ? "Fresh (today)"
      : ageDays === 1
      ? "1 day old"
      : `${ageDays} days old${isStale ? " — Stale" : ""}`;

  return {
    sourceType,
    sourceLabel,
    observedAt: parsed.toISOString(),
    ageDays,
    isStale,
    freshnessStatus,
    freshnessLabel,
  };
}

/** Days an imported indexed count has been unchanged, and whether that counts as stalled (> 14 days). */
export function computeIndexationStall(
  indexedStuckSince: string,
  now: Date = new Date(),
  stalledAfterDays: number = 14
): { stalledDays: number; isIndexationStalled: boolean } {
  const stuckDate = new Date(indexedStuckSince);
  const stalledDays = Number.isNaN(stuckDate.getTime())
    ? 0
    : Math.max(0, Math.floor((now.getTime() - stuckDate.getTime()) / (1000 * 60 * 60 * 24)));
  return { stalledDays, isIndexationStalled: stalledDays > stalledAfterDays };
}

export interface SearchAnalyticsQueryOptions {
  dimensions?: ("query" | "page" | "country" | "device" | "date")[];
  startDate?: string;
  endDate?: string;
  countryFilter?: string; // e.g. "gbr"
  deviceFilter?: "DESKTOP" | "MOBILE" | "TABLET";
  pageFilter?: string;
  queryFilter?: string;
  rowLimit?: number; // 10..25000
  startRow?: number; // pagination
}

export interface AdminGoogleSearchOverview {
  provider: "Google Search Console";
  propertyUrl: string;
  period: SearchConsolePeriod;
  status: ExternalProviderStatus;
  statusLabel: string;
  isConfigured: boolean;
  isConnected: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  totalClicks: number | null;
  totalImpressions: number | null;
  averageCtr: string | null;
  averagePosition: string | null;
  topQueries: SearchQueryMetric[];
  topPages: SearchPageMetric[];
  countries: SearchCountryMetric[];
  devices: SearchDeviceMetric[];
  dateRange: {
    startDate: string;
    endDate: string;
    label: string;
    dataLatencyNote: string;
  };
  lastPeriod: string;
  lastUpdated: string;
  freshness?: DataFreshnessInfo;
  /** How the figures were requested, so they can be reconciled with the Search Console UI. */
  reportingQuery?: GscReportingQueryInfo;
  notes: string;
}

export function getGoogleSearchConsoleConfig() {
  const siteUrl = process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL?.trim() || "https://ukcalc.jomovate.com/";
  const clientEmail = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || process.env.GOOGLE_CLIENT_EMAIL)?.trim() || "";
  const rawKey = (process.env.GOOGLE_SERVICE_ACCOUNT_KEY || process.env.GOOGLE_PRIVATE_KEY)?.trim() || "";

  return {
    siteUrl,
    clientEmail,
    privateKey: rawKey ? formatPEMPrivateKey(rawKey) : "",
    isConfigured: Boolean(clientEmail && rawKey),
  };
}

export function formatPEMPrivateKey(rawKey: string): string {
  let key = rawKey.trim();
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  key = key.replace(/\\n/g, "\n");
  key = key.replace(/\r/g, "");
  return key;
}

export function createGoogleServiceAccountJwt(
  clientEmail: string,
  privateKeyPem: string,
  scope: string = "https://www.googleapis.com/auth/webmasters.readonly"
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: "RS256",
    typ: "JWT",
  };
  const payload = {
    iss: clientEmail,
    scope,
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  const encodedHeader = Buffer.from(JSON.stringify(header)).toString("base64url");
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const unsignedToken = `${encodedHeader}.${encodedPayload}`;

  const signer = createSign("RSA-SHA256");
  signer.update(unsignedToken);
  const signature = signer.sign(privateKeyPem, "base64url");

  return `${unsignedToken}.${signature}`;
}

export async function fetchGoogleOAuthAccessToken(
  clientEmail: string,
  privateKeyPem: string
): Promise<{ accessToken: string } | { error: string; statusCode: number }> {
  try {
    const jwt = createGoogleServiceAccountJwt(clientEmail, privateKeyPem);
    const params = new URLSearchParams();
    params.append("grant_type", "urn:ietf:params:oauth:grant-type:jwt-bearer");
    params.append("assertion", jwt);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "UKCalc-Admin-Console/0.2.0",
      },
      body: params.toString(),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      const errorDesc = errorJson.error_description || errorJson.error || `HTTP ${res.status}`;
      return { error: errorDesc, statusCode: res.status };
    }

    let data: any;
    try {
      data = await res.json();
    } catch {
      return { error: "Malformed JSON in OAuth token response", statusCode: 502 };
    }
    if (!data || typeof data !== "object" || !data.access_token) {
      return { error: "Missing access_token in token response", statusCode: 502 };
    }

    return { accessToken: data.access_token };
  } catch (err: any) {
    return {
      error: err.name === "AbortError" ? "Token exchange timed out" : err.message || "Network error",
      statusCode: 504,
    };
  }
}

export function calculateGscDateRange(period: SearchConsolePeriod = "30d"): {
  startDate: string;
  endDate: string;
  label: string;
  dataLatencyNote: string;
} {
  const now = new Date();
  const lagDays = 3; // 3 days latency for finalized Search Console data

  const end = new Date(now);
  end.setDate(end.getDate() - lagDays);

  const start = new Date(end);
  if (period === "24h") {
    start.setDate(end.getDate());
  } else if (period === "7d") {
    start.setDate(end.getDate() - 6);
  } else {
    start.setDate(end.getDate() - 27);
  }

  const formatDate = (d: Date) => d.toISOString().split("T")[0];
  const startDateStr = formatDate(start);
  const endDateStr = formatDate(end);

  const dataLatencyNote =
    "Finalized Search Console data (2-3 day latency; real-time search data is not supported by Google Search Console API).";

  const label =
    period === "24h"
      ? `Latest Finalized Day (${endDateStr})`
      : period === "7d"
      ? `Last 7 Finalized Days (${startDateStr} to ${endDateStr})`
      : `Last 28 Finalized Days (${startDateStr} to ${endDateStr})`;

  return {
    startDate: startDateStr,
    endDate: endDateStr,
    label,
    dataLatencyNote,
  };
}

/**
 * Search type used for every Search Analytics request that feeds the admin
 * Search Performance panel. It is sent explicitly (rather than relying on the
 * API default) so that KPI totals, top queries and top pages always describe
 * the same slice of data as the Search Console Performance report filtered to
 * "Search type: Web".
 */
export const GSC_SEARCH_TYPE = "web" as const;
/** Finalised data only, matching the API default and the dashboard's latency note. */
export const GSC_DATA_STATE = "final" as const;
/** Number of rows shown in the Top Queries and Top Landing Pages tables. */
export const GSC_TOP_ROWS_LIMIT = 10;

/**
 * Property-wide Search Analytics totals for one reporting window, taken from a
 * single ungrouped request (no dimensions, aggregationType "byProperty").
 * These are the only values that may be shown as property KPIs: summing
 * top-N query or page rows under-reports impressions because Google omits
 * anonymised queries and every row beyond the row limit.
 */
export interface GscPropertyTotals {
  clicks: number;
  impressions: number;
  /** Click-through rate as a fraction (0..1), exactly as returned by Google. */
  ctr: number;
  /** Impression-weighted average position as returned by Google. */
  position: number;
}

export interface GscReportingQueryInfo {
  searchType: typeof GSC_SEARCH_TYPE;
  dataState: typeof GSC_DATA_STATE;
  totalsSource: "PROPERTY_AGGREGATE";
  totalsAggregationType: "byProperty";
  topRowsLimit: number;
}

export function getGscReportingQueryInfo(): GscReportingQueryInfo {
  return {
    searchType: GSC_SEARCH_TYPE,
    dataState: GSC_DATA_STATE,
    totalsSource: "PROPERTY_AGGREGATE",
    totalsAggregationType: "byProperty",
    topRowsLimit: GSC_TOP_ROWS_LIMIT,
  };
}

type SearchAnalyticsPostResult = { data?: any; error?: string; statusCode?: number };

async function postSearchAnalyticsQuery(
  accessToken: string,
  siteUrl: string,
  body: Record<string, unknown>,
  timeoutMs = 8000
): Promise<SearchAnalyticsPostResult> {
  try {
    const encodedSiteUrl = encodeURIComponent(siteUrl);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const res = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodedSiteUrl}/searchAnalytics/query`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "User-Agent": "UKCalc-Admin-Console/0.2.0",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        ...({ next: { revalidate: 300 } } as Record<string, unknown>),
      } as RequestInit
    );

    clearTimeout(timeoutId);

    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      const msg = errorJson.error?.message || errorJson.error_description || `HTTP ${res.status}`;
      return { error: msg, statusCode: res.status };
    }

    let data: any;
    try {
      data = await res.json();
    } catch {
      return { error: "Malformed JSON in Search Analytics API response", statusCode: 502 };
    }
    if (!data || typeof data !== "object" || (data.rows !== undefined && !Array.isArray(data.rows))) {
      return { error: "Malformed Search Analytics API response structure", statusCode: 502 };
    }
    return { data };
  } catch (err: any) {
    return {
      error: err.name === "AbortError" ? "GSC query timed out" : err.message || "Network error",
      statusCode: 504,
    };
  }
}

/**
 * Top-N rows grouped by one dimension (query or page). Used ONLY for the
 * Top Queries / Top Landing Pages tables, never for property totals.
 */
export async function queryGoogleSearchAnalytics(
  accessToken: string,
  siteUrl: string,
  startDate: string,
  endDate: string,
  dimension: "query" | "page"
): Promise<{ rows?: any[]; error?: string; statusCode?: number }> {
  const result = await postSearchAnalyticsQuery(accessToken, siteUrl, {
    startDate,
    endDate,
    type: GSC_SEARCH_TYPE,
    dataState: GSC_DATA_STATE,
    dimensions: [dimension],
    rowLimit: GSC_TOP_ROWS_LIMIT,
  });
  if (result.error) return { error: result.error, statusCode: result.statusCode };
  return { rows: result.data.rows || [] };
}

/**
 * Property-level totals: one ungrouped Search Analytics request (no
 * dimensions) for the same property, dates and search type as the top-N
 * tables. Google returns a single row whose clicks, impressions, CTR and
 * position match the Search Console Performance report totals.
 *
 * A response with no rows means Google recorded no data for the window and
 * is reported as genuine zero totals. Any other unexpected shape is treated
 * as malformed: totals are never estimated or derived from grouped rows.
 */
export async function queryGoogleSearchAnalyticsTotals(
  accessToken: string,
  siteUrl: string,
  startDate: string,
  endDate: string
): Promise<{ totals?: GscPropertyTotals; error?: string; statusCode?: number }> {
  const result = await postSearchAnalyticsQuery(accessToken, siteUrl, {
    startDate,
    endDate,
    type: GSC_SEARCH_TYPE,
    dataState: GSC_DATA_STATE,
    aggregationType: "byProperty",
  });
  if (result.error) return { error: result.error, statusCode: result.statusCode };

  const rows: any[] = result.data.rows || [];
  if (rows.length === 0) {
    return { totals: { clicks: 0, impressions: 0, ctr: 0, position: 0 } };
  }

  const row = rows[0];
  const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);
  const hasKeys = Array.isArray(row?.keys) && row.keys.length > 0;
  if (
    rows.length !== 1 ||
    hasKeys ||
    !isNum(row.clicks) ||
    !isNum(row.impressions) ||
    !isNum(row.ctr) ||
    !isNum(row.position)
  ) {
    return {
      error: "Malformed Search Analytics aggregate response (expected one ungrouped totals row)",
      statusCode: 502,
    };
  }

  return {
    totals: {
      clicks: row.clicks,
      impressions: row.impressions,
      ctr: row.ctr,
      position: row.position,
    },
  };
}

export function calculateImpressionWeightedPosition(
  items: { position?: number; impressions?: number }[] = []
): number {
  if (!items || items.length === 0) return 0;
  let totalWeighted = 0;
  let totalImpressions = 0;
  let sumPos = 0;

  for (const item of items) {
    const pos = typeof item.position === "number" ? item.position : 0;
    const imp = typeof item.impressions === "number" ? item.impressions : 0;
    totalWeighted += pos * imp;
    totalImpressions += imp;
    sumPos += pos;
  }

  if (totalImpressions === 0) {
    return Math.round((sumPos / items.length) * 10) / 10;
  }

  return Math.round((totalWeighted / totalImpressions) * 10) / 10;
}

export async function queryGoogleSearchAnalyticsAdvanced(
  accessToken: string,
  siteUrl: string,
  options: SearchAnalyticsQueryOptions = {}
): Promise<{
  rows?: any[];
  queryPagePairs?: QueryPagePairMetric[];
  countries?: SearchCountryMetric[];
  devices?: SearchDeviceMetric[];
  weightedPosition?: number;
  totalClicks?: number;
  totalImpressions?: number;
  averageCtr?: string;
  error?: string;
  statusCode?: number;
}> {
  try {
    const encodedSiteUrl = encodeURIComponent(siteUrl);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const body: Record<string, any> = {
      startDate: options.startDate,
      endDate: options.endDate,
      dimensions: options.dimensions || ["query"],
      rowLimit: Math.min(options.rowLimit || 25, 25000),
      startRow: options.startRow || 0,
    };

    const filters: any[] = [];

    if (options.countryFilter) {
      filters.push({
        dimension: "country",
        operator: "equals",
        expression: options.countryFilter.toLowerCase(),
      });
    }

    if (options.deviceFilter) {
      filters.push({
        dimension: "device",
        operator: "equals",
        expression: options.deviceFilter.toUpperCase(),
      });
    }

    if (options.pageFilter) {
      filters.push({
        dimension: "page",
        operator: "contains",
        expression: options.pageFilter,
      });
    }

    if (options.queryFilter) {
      filters.push({
        dimension: "query",
        operator: "contains",
        expression: options.queryFilter.toLowerCase(),
      });
    }

    if (filters.length > 0) {
      body.dimensionFilterGroups = [{ filters }];
    }

    const res = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodedSiteUrl}/searchAnalytics/query`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "User-Agent": "UKCalc-Admin-Console/0.2.0",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        ...({ next: { revalidate: 300 } } as Record<string, unknown>),
      } as RequestInit
    );

    clearTimeout(timeoutId);

    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      const msg = errorJson.error?.message || errorJson.error_description || `HTTP ${res.status}`;
      return { error: msg, statusCode: res.status };
    }

    let data: any;
    try {
      data = await res.json();
    } catch {
      return { error: "Malformed JSON in Search Analytics API response", statusCode: 502 };
    }
    if (!data || typeof data !== "object" || (data.rows !== undefined && !Array.isArray(data.rows))) {
      return { error: "Malformed Search Analytics API response structure", statusCode: 502 };
    }
    const rows: any[] = data.rows || [];

    const dims = options.dimensions || ["query"];
    const isQueryPage = dims.includes("query") && dims.includes("page");

    let totalClicks = 0;
    let totalImpressions = 0;
    const queryPagePairs: QueryPagePairMetric[] = [];
    const countries: SearchCountryMetric[] = [];
    const devices: SearchDeviceMetric[] = [];

    for (const r of rows) {
      const clicks = typeof r.clicks === "number" ? r.clicks : 0;
      const impressions = typeof r.impressions === "number" ? r.impressions : 0;
      const ctr = typeof r.ctr === "number" ? `${(r.ctr * 100).toFixed(1)}%` : "0.0%";
      const position = typeof r.position === "number" ? Math.round(r.position * 10) / 10 : 0;

      totalClicks += clicks;
      totalImpressions += impressions;

      if (isQueryPage) {
        const queryIdx = dims.indexOf("query");
        const pageIdx = dims.indexOf("page");
        const q = Array.isArray(r.keys) ? r.keys[queryIdx] || "Unknown" : "Unknown";
        const p = Array.isArray(r.keys) ? r.keys[pageIdx] || "Unknown" : "Unknown";
        queryPagePairs.push({
          query: q,
          page: p,
          clicks,
          impressions,
          ctr,
          position,
        });
      } else if (dims.length === 1 && dims[0] === "country") {
        const c = Array.isArray(r.keys) ? r.keys[0] || "Unknown" : r.keys || "Unknown";
        countries.push({
          country: c.toUpperCase() === "GBR" ? "United Kingdom (GBR)" : c.toUpperCase(),
          clicks,
          impressions,
        });
      } else if (dims.length === 1 && dims[0] === "device") {
        const d = Array.isArray(r.keys) ? r.keys[0] || "Unknown" : r.keys || "Unknown";
        devices.push({
          device: d.toUpperCase(),
          clicks,
          impressions,
        });
      }
    }

    const weightedPosition = calculateImpressionWeightedPosition(rows);
    const averageCtr = totalImpressions > 0 ? `${((totalClicks / totalImpressions) * 100).toFixed(1)}%` : "0.0%";

    return {
      rows,
      queryPagePairs: isQueryPage ? queryPagePairs : undefined,
      countries: dims.includes("country") ? countries : undefined,
      devices: dims.includes("device") ? devices : undefined,
      weightedPosition,
      totalClicks,
      totalImpressions,
      averageCtr,
    };
  } catch (err: any) {
    return {
      error: err.name === "AbortError" ? "GSC query timed out" : err.message || "Network error",
      statusCode: 504,
    };
  }
}

function mapSearchAnalyticsRow(row: any) {
  const clicks = typeof row.clicks === "number" ? row.clicks : 0;
  const impressions = typeof row.impressions === "number" ? row.impressions : 0;
  const ctr = typeof row.ctr === "number" ? `${(row.ctr * 100).toFixed(1)}%` : "0.0%";
  const position = typeof row.position === "number" ? Math.round(row.position * 10) / 10 : 0;
  const key = Array.isArray(row.keys) ? row.keys[0] : row.keys || "Unknown";
  return { key, clicks, impressions, ctr, position };
}

/**
 * Builds the admin overview. Property KPIs (clicks, impressions, CTR and
 * average position) come exclusively from `totals`, the ungrouped
 * property-level request. Query and page rows populate the top-N tables only
 * and are never summed into KPIs.
 */
export function mapGoogleSearchAnalyticsResponse(
  totals: GscPropertyTotals,
  queryRows: any[] = [],
  pageRows: any[] = [],
  propertyUrl: string = "https://ukcalc.jomovate.com/",
  period: SearchConsolePeriod = "30d",
  dateRangeOverride?: any
): AdminGoogleSearchOverview {
  const dateRange = dateRangeOverride || calculateGscDateRange(period);

  const topQueries: SearchQueryMetric[] = queryRows.map((row) => {
    const { key, ...m } = mapSearchAnalyticsRow(row);
    return { query: key, ...m };
  });
  const topPages: SearchPageMetric[] = pageRows.map((row) => {
    const { key, ...m } = mapSearchAnalyticsRow(row);
    return { page: key, ...m };
  });

  const isZeroData = totals.impressions === 0 && totals.clicks === 0;

  return {
    provider: "Google Search Console",
    propertyUrl,
    period,
    status: "CONNECTED",
    statusLabel: isZeroData
      ? "Google Search Console Connected (Zero Data Recorded)"
      : "Google Search Console Connected",
    isConfigured: true,
    isConnected: true,
    errorCode: null,
    errorMessage: null,
    totalClicks: totals.clicks,
    totalImpressions: totals.impressions,
    averageCtr: `${(totals.ctr * 100).toFixed(1)}%`,
    averagePosition: (Math.round(totals.position * 10) / 10).toFixed(1),
    topQueries: topQueries.slice(0, GSC_TOP_ROWS_LIMIT),
    topPages: topPages.slice(0, GSC_TOP_ROWS_LIMIT),
    countries: [],
    devices: [],
    dateRange,
    lastPeriod: dateRange.label,
    lastUpdated: new Date().toISOString(),
    freshness: evaluateDataFreshness(dateRange.endDate, "GSC_API_SEARCH_ANALYTICS", 5),
    reportingQuery: getGscReportingQueryInfo(),
    notes:
      "Official organic Google Search performance metrics from Google Search Console API (webmasters.readonly). KPI totals come from a separate property-level request (search type: web); top queries and pages are listed separately and are not summed.",
  };
}

export function buildEmptyGoogleSearchOverview(
  propertyUrl: string = "https://ukcalc.jomovate.com/",
  status: ExternalProviderStatus = "NOT_CONFIGURED",
  statusLabel?: string,
  errorCode: string | null = null,
  errorMessage: string | null = null,
  period: SearchConsolePeriod = "30d"
): AdminGoogleSearchOverview {
  const config = getGoogleSearchConsoleConfig();
  const dateRange = calculateGscDateRange(period);

  let finalStatus = status;
  let finalLabel = statusLabel;

  if (!finalLabel) {
    if (status === "AUTH_ERROR") {
      finalLabel = "Google Authentication Failed";
    } else if (status === "PERMISSION_DENIED") {
      finalLabel = "Search Console Permission Denied";
    } else if (status === "RATE_LIMITED") {
      finalLabel = "Google API Rate Limit Exceeded";
    } else if (status === "QUERY_ERROR") {
      finalLabel = "Search Analytics Query Error";
    } else if (status === "UNAVAILABLE") {
      finalLabel = "Search Console API Unreachable";
    } else if (config.isConfigured) {
      finalStatus = "CONFIGURED";
      finalLabel = "Credentials Configured (Awaiting Sync)";
    } else {
      finalStatus = "NOT_CONFIGURED";
      finalLabel = "Google Search Console — Not Configured";
    }
  }

  let finalErrorMsg = errorMessage;
  if (!finalErrorMsg) {
    if (finalStatus === "NOT_CONFIGURED") {
      finalErrorMsg =
        "Google Search Console credentials (GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_KEY) are not configured in environment variables.";
    } else if (finalStatus === "AUTH_ERROR") {
      finalErrorMsg =
        "Failed to authenticate with Google OAuth2 using the configured service account credentials.";
    } else if (finalStatus === "PERMISSION_DENIED") {
      finalErrorMsg =
        `Service account email does not have Read permission on property ${propertyUrl} in Google Search Console.`;
    }
  }

  return {
    provider: "Google Search Console",
    propertyUrl: config.siteUrl || propertyUrl,
    period,
    status: finalStatus,
    statusLabel: finalLabel,
    isConfigured: config.isConfigured,
    isConnected: false,
    errorCode: errorCode || (finalStatus !== "CONFIGURED" ? finalStatus : null),
    errorMessage: finalErrorMsg,
    totalClicks: null,
    totalImpressions: null,
    averageCtr: null,
    averagePosition: null,
    topQueries: [],
    topPages: [],
    countries: [],
    devices: [],
    dateRange,
    lastPeriod: dateRange.label,
    lastUpdated: "Not available",
    freshness: evaluateDataFreshness(null, "GSC_API_SEARCH_ANALYTICS", 5),
    reportingQuery: getGscReportingQueryInfo(),
    notes: config.isConfigured
      ? "Google Search Console service account configured. Read-only metrics are fetched on demand when /seo is loaded (no scheduled sync)."
      : "Google Search Console is not connected. To connect, provision GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_KEY.",
  };
}

export async function fetchLiveGoogleSearchOverview(
  period: SearchConsolePeriod = "30d",
  siteUrlOverride?: string
): Promise<AdminGoogleSearchOverview> {
  const config = getGoogleSearchConsoleConfig();
  const siteUrl = siteUrlOverride?.trim() || config.siteUrl || "https://ukcalc.jomovate.com/";

  if (!config.clientEmail || !config.privateKey) {
    return buildEmptyGoogleSearchOverview(
      siteUrl,
      "NOT_CONFIGURED",
      "Google Search Console — Not Configured",
      "NOT_CONFIGURED",
      "Google Search Console credentials (GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_KEY) are not provisioned in environment variables.",
      period
    );
  }

  const cacheKey = `${siteUrl}:${period}`;
  const cached = gscAnalyticsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const cooldownUntil = gscCooldownUntil.get("analytics") ?? 0;
  if (cooldownUntil > Date.now()) {
    return buildEmptyGoogleSearchOverview(
      siteUrl,
      "RATE_LIMITED",
      "Google API Rate Limit Exceeded",
      "RATE_LIMITED",
      `Search Console API returned HTTP 429. Requests paused until ${new Date(cooldownUntil).toISOString()} to protect quota.`,
      period
    );
  }

  return dedupe(`analytics:${cacheKey}`, async () => {
    const result = await fetchLiveGoogleSearchOverviewUncached(config, siteUrl, period);
    if (result.status === "RATE_LIMITED" || result.errorCode === "RATE_LIMITED") {
      gscCooldownUntil.set("analytics", Date.now() + GSC_RATE_LIMIT_COOLDOWN_MS);
    }
    gscAnalyticsCache.set(cacheKey, {
      expiresAt: Date.now() + cacheTtlFor(result.status, GSC_ANALYTICS_CACHE_TTL_MS),
      value: result,
    });
    return result;
  });
}

async function fetchLiveGoogleSearchOverviewUncached(
  config: ReturnType<typeof getGoogleSearchConsoleConfig>,
  siteUrl: string,
  period: SearchConsolePeriod
): Promise<AdminGoogleSearchOverview> {
  // 1. Authenticate & Obtain OAuth2 Access Token
  const tokenResult = await fetchGoogleOAuthAccessToken(config.clientEmail, config.privateKey);
  if ("error" in tokenResult) {
    const isAuth = tokenResult.statusCode === 400 || tokenResult.statusCode === 401;
    const isForbidden = tokenResult.statusCode === 403;
    const isRateLimited = tokenResult.statusCode === 429;
    return buildEmptyGoogleSearchOverview(
      siteUrl,
      isForbidden
        ? "PERMISSION_DENIED"
        : isRateLimited
        ? "RATE_LIMITED"
        : isAuth
        ? "AUTH_ERROR"
        : "UNAVAILABLE",
      isForbidden
        ? "Search Console Permission Denied"
        : isRateLimited
        ? "Google API Rate Limit Exceeded"
        : isAuth
        ? "Google Authentication Failed"
        : "OAuth Token Exchange Failed",
      isForbidden
        ? "PERMISSION_DENIED"
        : isRateLimited
        ? "RATE_LIMITED"
        : isAuth
        ? "AUTH_ERROR"
        : "NETWORK_ERROR",
      tokenResult.error,
      period
    );
  }

  const accessToken = tokenResult.accessToken;
  const dateRange = calculateGscDateRange(period);

  return fetchGoogleSearchOverviewForDateRange(accessToken, siteUrl, dateRange, period, config.clientEmail);
}

export type GscDateRange = ReturnType<typeof calculateGscDateRange>;

/** Maps a failed Search Analytics request to an overview with no KPI figures. */
function buildSearchAnalyticsFailureOverview(
  failure: { error?: string; statusCode?: number },
  siteUrl: string,
  period: SearchConsolePeriod,
  dateRange: GscDateRange,
  clientEmail: string
): AdminGoogleSearchOverview {
  const message = failure.error || "Search Analytics request failed";
  let overview: AdminGoogleSearchOverview;
  if (failure.statusCode === 401) {
    overview = buildEmptyGoogleSearchOverview(siteUrl, "AUTH_ERROR", "Google Authentication Failed", "AUTH_ERROR", message, period);
  } else if (failure.statusCode === 403) {
    overview = buildEmptyGoogleSearchOverview(
      siteUrl,
      "PERMISSION_DENIED",
      "Search Console Permission Denied",
      "PERMISSION_DENIED",
      `Service account email (${clientEmail}) does not have Read permission on property ${siteUrl} in Google Search Console.`,
      period
    );
  } else if (failure.statusCode === 429) {
    overview = buildEmptyGoogleSearchOverview(
      siteUrl,
      "RATE_LIMITED",
      "Google API Rate Limit Exceeded",
      "RATE_LIMITED",
      "Search Console API rate limit exceeded. Retrying shortly.",
      period
    );
  } else if (failure.statusCode === 400) {
    overview = buildEmptyGoogleSearchOverview(siteUrl, "QUERY_ERROR", "Search Analytics Query Error", "QUERY_ERROR", message, period);
  } else {
    overview = buildEmptyGoogleSearchOverview(
      siteUrl,
      "UNAVAILABLE",
      "Google Search Console Unreachable",
      failure.statusCode === 502 ? "MALFORMED_RESPONSE" : "NETWORK_ERROR",
      message,
      period
    );
  }
  return { ...overview, dateRange, lastPeriod: dateRange.label, reportingQuery: getGscReportingQueryInfo() };
}

/**
 * Fetches the Search Performance overview for an explicit reporting window.
 *
 * 1. Property totals: one ungrouped request (same property, dates and search
 *    type). If it fails, the overview reports the failure with null KPIs;
 *    grouped rows are never substituted for totals.
 * 2. Top queries and 3. top pages: separate top-N requests for the tables. If
 *    either fails, verified totals are kept but the overview is DEGRADED.
 *
 * Exported so that the same code path can be exercised for a fixed window in
 * regression tests and in scripts/gsc-reconcile.ts.
 */
export async function fetchGoogleSearchOverviewForDateRange(
  accessToken: string,
  siteUrl: string,
  dateRange: GscDateRange,
  period: SearchConsolePeriod = "30d",
  clientEmail: string = ""
): Promise<AdminGoogleSearchOverview> {
  // 1. Property-level totals (KPIs)
  const totalsResult = await queryGoogleSearchAnalyticsTotals(
    accessToken,
    siteUrl,
    dateRange.startDate,
    dateRange.endDate
  );
  if (totalsResult.error || !totalsResult.totals) {
    const failed = buildSearchAnalyticsFailureOverview(totalsResult, siteUrl, period, dateRange, clientEmail);
    return {
      ...failed,
      errorMessage: `Property totals request failed: ${failed.errorMessage || totalsResult.error || "unknown error"}`,
    };
  }
  const totals = totalsResult.totals;

  // 2. Top queries (table only)
  const queryResult = await queryGoogleSearchAnalytics(
    accessToken,
    siteUrl,
    dateRange.startDate,
    dateRange.endDate,
    "query"
  );

  // 3. Top landing pages (table only); skipped if queries already failed
  const pageResult = queryResult.error
    ? { error: "Skipped after top queries request failed", statusCode: queryResult.statusCode }
    : await queryGoogleSearchAnalytics(accessToken, siteUrl, dateRange.startDate, dateRange.endDate, "page");

  if (queryResult.error || pageResult.error) {
    const partial = mapGoogleSearchAnalyticsResponse(
      totals,
      queryResult.rows || [],
      pageResult.rows || [],
      siteUrl,
      period,
      dateRange
    );
    const failedPart = queryResult.error ? "Top queries" : "Landing pages";
    const failure = queryResult.error ? queryResult : pageResult;
    return {
      ...partial,
      status: "DEGRADED",
      statusLabel: queryResult.error
        ? "Partial Search Analytics Failure (Top Queries and Landing Pages Unavailable)"
        : "Partial Search Analytics Failure (Landing Pages Unavailable)",
      isConnected: false,
      errorCode: failure.statusCode === 429 ? "RATE_LIMITED" : "PARTIAL_FAILURE",
      errorMessage: `Property totals loaded, but ${failedPart.toLowerCase()} query failed: ${failure.error}`,
      freshness: {
        ...evaluateDataFreshness(null, "GSC_API_SEARCH_ANALYTICS", 5),
        freshnessLabel: "Partial failure — incomplete data",
      },
    };
  }

  return mapGoogleSearchAnalyticsResponse(
    totals,
    queryResult.rows || [],
    pageResult.rows || [],
    siteUrl,
    period,
    dateRange
  );
}

export async function getAdminGoogleSearchOverview(
  period: SearchConsolePeriod = "30d"
): Promise<AdminGoogleSearchOverview> {
  return fetchLiveGoogleSearchOverview(period);
}

export function getSafeGoogleSearchStatus(overview: AdminGoogleSearchOverview) {
  return {
    provider: overview.provider,
    propertyUrl: overview.propertyUrl,
    period: overview.period,
    status: overview.status,
    statusLabel: overview.statusLabel,
    isConfigured: overview.isConfigured,
    isConnected: overview.isConnected,
    errorCode: overview.errorCode,
    errorMessage: overview.errorMessage,
    totalClicks: overview.totalClicks,
    totalImpressions: overview.totalImpressions,
    averageCtr: overview.averageCtr,
    averagePosition: overview.averagePosition,
    topQueries: overview.topQueries,
    topPages: overview.topPages,
    dateRange: overview.dateRange,
    lastPeriod: overview.lastPeriod,
    lastUpdated: overview.lastUpdated,
    freshness: overview.freshness || evaluateDataFreshness(overview.isConnected ? overview.dateRange.endDate : null, "GSC_API_SEARCH_ANALYTICS", 5),
    reportingQuery: overview.reportingQuery || getGscReportingQueryInfo(),
    notes: overview.notes,
  };
}

export async function inspectGoogleSearchUrl(
  accessToken: string,
  inspectionUrl: string,
  siteUrl: string,
  label: string = inspectionUrl
): Promise<UrlInspectionMetric> {
  const normalizedBase = siteUrl.replace(/\/$/, "");
  const fullUrl = inspectionUrl.startsWith("http")
    ? inspectionUrl
    : `${normalizedBase}${inspectionUrl.startsWith("/") ? inspectionUrl : `/${inspectionUrl}`}`;
  const path = fullUrl.startsWith(normalizedBase)
    ? fullUrl.slice(normalizedBase.length) || "/"
    : inspectionUrl;
  const inspectedAt = new Date().toISOString();

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(
      "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "User-Agent": "UKCalc-Admin-Console/0.2.0",
        },
        body: JSON.stringify({
          inspectionUrl: fullUrl,
          siteUrl,
          languageCode: "en-GB",
        }),
        signal: controller.signal,
        ...({ next: { revalidate: 3600 } } as Record<string, unknown>),
      } as RequestInit
    );

    clearTimeout(timeoutId);

    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      const msg = errorJson.error?.message || `HTTP ${res.status}`;
      return {
        url: fullUrl,
        path,
        label,
        verdict: "ERROR",
        coverageState: `API Error (${res.status})`,
        indexingState: "UNKNOWN",
        lastCrawlTime: null,
        googleCanonical: null,
        userCanonical: null,
        pageFetchState: "UNKNOWN",
        robotsTxtState: "UNKNOWN",
        crawledAs: null,
        inspectedAt,
        statusCode: res.status,
        error: msg,
      };
    }

    let data: any;
    try {
      data = await res.json();
    } catch {
      return {
        url: fullUrl,
        path,
        label,
        verdict: "ERROR",
        coverageState: "Malformed API response",
        indexingState: "UNKNOWN",
        lastCrawlTime: null,
        googleCanonical: null,
        userCanonical: null,
        pageFetchState: "UNKNOWN",
        robotsTxtState: "UNKNOWN",
        crawledAs: null,
        inspectedAt,
        statusCode: 502,
        error: "Malformed JSON in URL Inspection API response",
      };
    }

    const idx = data?.inspectionResult?.indexStatusResult;
    if (!idx || typeof idx !== "object") {
      return {
        url: fullUrl,
        path,
        label,
        verdict: "ERROR",
        coverageState: "Malformed API response",
        indexingState: "UNKNOWN",
        lastCrawlTime: null,
        googleCanonical: null,
        userCanonical: null,
        pageFetchState: "UNKNOWN",
        robotsTxtState: "UNKNOWN",
        crawledAs: null,
        inspectedAt,
        statusCode: 502,
        error: "Missing inspectionResult.indexStatusResult in URL Inspection API response",
      };
    }

    return {
      url: fullUrl,
      path,
      label,
      verdict: idx.verdict || "VERDICT_UNSPECIFIED",
      coverageState: idx.coverageState || "Unknown",
      indexingState: idx.indexingState || "INDEXING_STATE_UNSPECIFIED",
      lastCrawlTime: idx.lastCrawlTime || null,
      googleCanonical: idx.googleCanonical || null,
      userCanonical: idx.userCanonical || null,
      pageFetchState: idx.pageFetchState || "PAGE_FETCH_STATE_UNSPECIFIED",
      robotsTxtState: idx.robotsTxtState || "ROBOTS_TXT_STATE_UNSPECIFIED",
      crawledAs: idx.crawledAs || null,
      inspectedAt,
      statusCode: 200,
    };
  } catch (err: any) {
    return {
      url: fullUrl,
      path,
      label,
      verdict: "ERROR",
      coverageState: err.name === "AbortError" ? "Timed out" : "Network error",
      indexingState: "UNKNOWN",
      lastCrawlTime: null,
      googleCanonical: null,
      userCanonical: null,
      pageFetchState: "UNKNOWN",
      robotsTxtState: "UNKNOWN",
      crawledAs: null,
      inspectedAt,
      statusCode: err.name === "AbortError" ? 504 : 503,
      error: err.message || "Network error",
    };
  }
}

export async function fetchGoogleSearchSitemaps(
  accessToken: string,
  siteUrl: string
): Promise<{ sitemaps: GscSitemapMetric[]; error?: string; statusCode?: number }> {
  try {
    const encodedSiteUrl = encodeURIComponent(siteUrl);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodedSiteUrl}/sitemaps`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "User-Agent": "UKCalc-Admin-Console/0.2.0",
        },
        signal: controller.signal,
        ...({ next: { revalidate: 1800 } } as Record<string, unknown>),
      } as RequestInit
    );

    clearTimeout(timeoutId);

    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      return {
        sitemaps: [],
        error: errorJson.error?.message || `HTTP ${res.status}`,
        statusCode: res.status,
      };
    }

    let data: any;
    try {
      data = await res.json();
    } catch {
      return {
        sitemaps: [],
        error: "Malformed JSON in Sitemaps API response",
        statusCode: 502,
      };
    }
    if (!data || typeof data !== "object" || (data.sitemap !== undefined && !Array.isArray(data.sitemap))) {
      return {
        sitemaps: [],
        error: "Malformed Sitemaps API response structure",
        statusCode: 502,
      };
    }
    const rawList: any[] = data.sitemap || [];

    const sitemaps: GscSitemapMetric[] = rawList.map((s) => {
      const webContent = Array.isArray(s.contents)
        ? s.contents.find((c: any) => c.type === "web") || s.contents[0]
        : null;
      return {
        path: s.path || "",
        lastSubmitted: s.lastSubmitted || null,
        lastDownloaded: s.lastDownloaded || null,
        isPending: Boolean(s.isPending),
        warnings: Number(s.warnings || 0),
        errors: Number(s.errors || 0),
        submittedUrls: webContent?.submitted != null ? Number(webContent.submitted) : null,
      };
    });

    return { sitemaps };
  } catch (err: any) {
    return {
      sitemaps: [],
      error: err.name === "AbortError" ? "Sitemaps API timed out" : err.message || "Network error",
      statusCode: 504,
    };
  }
}

export async function getAdminGscIndexMonitoring(
  targetPaths: Array<{ path: string; label: string }> = PRIORITY_INSPECTION_URLS,
  siteUrlOverride?: string
): Promise<AdminGscIndexMonitoring> {
  const config = getGoogleSearchConsoleConfig();
  const siteUrl = siteUrlOverride?.trim() || config.siteUrl || "https://ukcalc.jomovate.com/";

  if (!config.clientEmail || !config.privateKey) {
    return {
      provider: "Google Search Console URL Inspection API",
      propertyUrl: siteUrl,
      status: "NOT_CONFIGURED",
      statusLabel: "Google Search Console — Not Configured",
      isConfigured: false,
      isConnected: false,
      errorCode: "NOT_CONFIGURED",
      errorMessage:
        "Google Search Console credentials (GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_KEY) are not provisioned.",
      inspections: [],
      sitemaps: [],
      freshness: evaluateDataFreshness(null, "GSC_API_URL_INSPECTION", 1),
      lastUpdated: "Not available",
    };
  }

  const boundedTargets = targetPaths.slice(0, MAX_INSPECTION_URLS_PER_RUN);
  const cacheKey = `${siteUrl}:${boundedTargets.map((t) => t.path).join(",")}`;
  const cached = gscInspectionCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const cooldownUntil = gscCooldownUntil.get("inspection") ?? 0;
  if (cooldownUntil > Date.now()) {
    return {
      provider: "Google Search Console URL Inspection API",
      propertyUrl: siteUrl,
      status: "RATE_LIMITED",
      statusLabel: "Google API Rate Limit Exceeded",
      isConfigured: true,
      isConnected: false,
      errorCode: "RATE_LIMITED",
      errorMessage: `URL Inspection / Sitemaps API returned HTTP 429. Requests paused until ${new Date(cooldownUntil).toISOString()} to protect quota.`,
      inspections: [],
      sitemaps: [],
      freshness: evaluateDataFreshness(null, "GSC_API_URL_INSPECTION", 1),
      lastUpdated: "Not available",
    };
  }

  return dedupe(`inspection:${cacheKey}`, async () => {
    const result = await getAdminGscIndexMonitoringUncached(config, siteUrl, boundedTargets);
    if (result.status === "RATE_LIMITED" || result.errorCode === "RATE_LIMITED") {
      gscCooldownUntil.set("inspection", Date.now() + GSC_RATE_LIMIT_COOLDOWN_MS);
    }
    gscInspectionCache.set(cacheKey, {
      expiresAt: Date.now() + cacheTtlFor(result.status, GSC_INSPECTION_CACHE_TTL_MS),
      value: result,
    });
    return result;
  });
}

async function getAdminGscIndexMonitoringUncached(
  config: ReturnType<typeof getGoogleSearchConsoleConfig>,
  siteUrl: string,
  boundedTargets: Array<{ path: string; label: string }>
): Promise<AdminGscIndexMonitoring> {
  const tokenResult = await fetchGoogleOAuthAccessToken(config.clientEmail, config.privateKey);
  if ("error" in tokenResult) {
    const isAuth = tokenResult.statusCode === 400 || tokenResult.statusCode === 401;
    const isForbidden = tokenResult.statusCode === 403;
    const isRateLimited = tokenResult.statusCode === 429;
    return {
      provider: "Google Search Console URL Inspection API",
      propertyUrl: siteUrl,
      status: isForbidden
        ? "PERMISSION_DENIED"
        : isRateLimited
        ? "RATE_LIMITED"
        : isAuth
        ? "AUTH_ERROR"
        : "UNAVAILABLE",
      statusLabel: isForbidden
        ? "Search Console Permission Denied"
        : isRateLimited
        ? "Google API Rate Limit Exceeded"
        : isAuth
        ? "Google Authentication Failed"
        : "OAuth Token Exchange Failed",
      isConfigured: true,
      isConnected: false,
      errorCode: isForbidden
        ? "PERMISSION_DENIED"
        : isRateLimited
        ? "RATE_LIMITED"
        : isAuth
        ? "AUTH_ERROR"
        : "NETWORK_ERROR",
      errorMessage: tokenResult.error,
      inspections: [],
      sitemaps: [],
      freshness: evaluateDataFreshness(null, "GSC_API_URL_INSPECTION", 1),
      lastUpdated: "Not available",
    };
  }

  const accessToken = tokenResult.accessToken;
  const [sitemapsResult, inspections] = await Promise.all([
    fetchGoogleSearchSitemaps(accessToken, siteUrl),
    Promise.all(
      boundedTargets.map((item) =>
        inspectGoogleSearchUrl(accessToken, item.path, siteUrl, item.label)
      )
    ),
  ]);

  const failedInspections = inspections.filter((i) => Boolean(i.error));
  const succeededInspections = inspections.filter((i) => !i.error);
  const allStatusCodes = [
    ...(sitemapsResult.statusCode ? [sitemapsResult.statusCode] : []),
    ...failedInspections.map((i) => i.statusCode).filter((c): c is number => typeof c === "number"),
  ];

  const has403 = allStatusCodes.includes(403);
  const has401 = allStatusCodes.includes(401);
  const has429 = allStatusCodes.includes(429);

  if (has403) {
    return {
      provider: "Google Search Console URL Inspection API",
      propertyUrl: siteUrl,
      status: "PERMISSION_DENIED",
      statusLabel: "Search Console Permission Denied",
      isConfigured: true,
      isConnected: false,
      errorCode: "PERMISSION_DENIED",
      errorMessage: `Service account (${config.clientEmail}) lacks Read permission on ${siteUrl} for URL Inspection / Sitemaps API.`,
      inspections: [],
      sitemaps: [],
      freshness: evaluateDataFreshness(null, "GSC_API_URL_INSPECTION", 1),
      lastUpdated: "Not available",
    };
  }

  if (has401 && succeededInspections.length === 0) {
    return {
      provider: "Google Search Console URL Inspection API",
      propertyUrl: siteUrl,
      status: "AUTH_ERROR",
      statusLabel: "Google Authentication Failed",
      isConfigured: true,
      isConnected: false,
      errorCode: "AUTH_ERROR",
      errorMessage: sitemapsResult.error || failedInspections[0]?.error || "HTTP 401 Unauthorized",
      inspections: [],
      sitemaps: [],
      freshness: evaluateDataFreshness(null, "GSC_API_URL_INSPECTION", 1),
      lastUpdated: "Not available",
    };
  }

  if (has429 && succeededInspections.length === 0) {
    return {
      provider: "Google Search Console URL Inspection API",
      propertyUrl: siteUrl,
      status: "RATE_LIMITED",
      statusLabel: "Google API Rate Limit Exceeded",
      isConfigured: true,
      isConnected: false,
      errorCode: "RATE_LIMITED",
      errorMessage: "Google Search Console URL Inspection quota exceeded (HTTP 429).",
      inspections: [],
      sitemaps: [],
      freshness: evaluateDataFreshness(null, "GSC_API_URL_INSPECTION", 1),
      lastUpdated: "Not available",
    };
  }

  if (succeededInspections.length === 0 && (failedInspections.length > 0 || sitemapsResult.error)) {
    return {
      provider: "Google Search Console URL Inspection API",
      propertyUrl: siteUrl,
      status: "UNAVAILABLE",
      statusLabel: "Search Console API Unreachable",
      isConfigured: true,
      isConnected: false,
      errorCode: allStatusCodes.includes(502) ? "MALFORMED_RESPONSE" : "UNAVAILABLE",
      errorMessage:
        failedInspections[0]?.error ||
        sitemapsResult.error ||
        "All URL Inspection and Sitemaps API requests failed.",
      inspections: [],
      sitemaps: [],
      freshness: evaluateDataFreshness(null, "GSC_API_URL_INSPECTION", 1),
      lastUpdated: "Not available",
    };
  }

  const nowIso = new Date().toISOString();

  if (failedInspections.length > 0 || sitemapsResult.error) {
    const reasons = [
      ...(sitemapsResult.error ? [`Sitemaps API: ${sitemapsResult.error}`] : []),
      ...failedInspections.map((f) => `${f.path}: ${f.error}`),
    ];
    return {
      provider: "Google Search Console URL Inspection API",
      propertyUrl: siteUrl,
      status: "DEGRADED",
      statusLabel: has429
        ? "URL Inspection Partially Rate Limited"
        : "Partial URL Inspection Failure",
      isConfigured: true,
      isConnected: false,
      errorCode: has429 ? "RATE_LIMITED" : "PARTIAL_FAILURE",
      errorMessage: `${failedInspections.length} URL(s) or Sitemaps query failed: ${reasons.slice(0, 3).join("; ")}`,
      inspections,
      sitemaps: sitemapsResult.sitemaps,
      freshness: {
        ...evaluateDataFreshness(nowIso, "GSC_API_URL_INSPECTION", 1),
        isStale: true,
        freshnessStatus: "STALE",
        freshnessLabel: "Partial failure — incomplete inspection data",
      },
      lastUpdated: nowIso,
    };
  }

  return {
    provider: "Google Search Console URL Inspection API",
    propertyUrl: siteUrl,
    status: "CONNECTED",
    statusLabel: "URL Inspection & Sitemaps API Connected",
    isConfigured: true,
    isConnected: true,
    errorCode: null,
    errorMessage: null,
    inspections,
    sitemaps: sitemapsResult.sitemaps,
    freshness: evaluateDataFreshness(nowIso, "GSC_API_URL_INSPECTION", 1),
    lastUpdated: nowIso,
  };
}

