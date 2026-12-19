/*
 * Reconcile the admin Search Performance KPIs with Google Search Console for
 * an identical reporting window.
 *
 * Runs the same code path as the /seo dashboard
 * (fetchGoogleSearchOverviewForDateRange) for an explicit window and prints the
 * property-level totals beside the top-10 query sum that the old code reported.
 * Optionally compares them with figures read from the Search Console
 * Performance report (Search type: Web, same dates).
 *
 * Read-only: uses the webmasters.readonly service account already configured
 * for the admin app (GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_KEY,
 * optional GOOGLE_SEARCH_CONSOLE_SITE_URL).
 *
 * Usage:
 *   npm run gsc:reconcile -- --start 2026-12-01 --end 2026-12-16 \
 *     [--expect-impressions 19586] [--expect-clicks N]
 */
import {
  fetchGoogleOAuthAccessToken,
  fetchGoogleSearchOverviewForDateRange,
  getGoogleSearchConsoleConfig,
} from "../apps/admin/src/lib/admin-data/google-search-console.js";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

async function main(): Promise<number> {
  const start = arg("start");
  const end = arg("end");
  if (!start || !end || !ISO_DATE.test(start) || !ISO_DATE.test(end) || start > end) {
    console.error("Usage: npm run gsc:reconcile -- --start YYYY-MM-DD --end YYYY-MM-DD [--expect-impressions N] [--expect-clicks N]");
    return 2;
  }

  const config = getGoogleSearchConsoleConfig();
  if (!config.clientEmail || !config.privateKey) {
    console.error("GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_KEY must be set.");
    return 2;
  }

  const token = await fetchGoogleOAuthAccessToken(config.clientEmail, config.privateKey);
  if ("error" in token) {
    console.error(`OAuth token exchange failed (HTTP ${token.statusCode}): ${token.error}`);
    return 1;
  }

  const range = { startDate: start, endDate: end, label: `${start} to ${end}`, dataLatencyNote: "" };
  const o = await fetchGoogleSearchOverviewForDateRange(token.accessToken, config.siteUrl, range, "30d", config.clientEmail);

  const topTenImpressions = o.topQueries.reduce((s, q) => s + q.impressions, 0);
  const topTenClicks = o.topQueries.reduce((s, q) => s + q.clicks, 0);

  console.log(`Property:        ${o.propertyUrl}`);
  console.log(`Window:          ${o.dateRange.startDate} to ${o.dateRange.endDate}`);
  console.log(`Search type:     ${o.reportingQuery?.searchType ?? "web"} (data state: ${o.reportingQuery?.dataState ?? "final"})`);
  console.log(`Status:          ${o.status}${o.errorMessage ? ` (${o.errorMessage})` : ""}`);
  console.log("");
  console.log("Dashboard KPIs (property aggregate):");
  console.log(`  Clicks:        ${o.totalClicks ?? "not available"}`);
  console.log(`  Impressions:   ${o.totalImpressions ?? "not available"}`);
  console.log(`  CTR:           ${o.averageCtr ?? "not available"}`);
  console.log(`  Avg position:  ${o.averagePosition ?? "not available"}`);
  console.log("");
  console.log(`Top-${o.topQueries.length} query rows sum (previous, defective method): ${topTenClicks} clicks, ${topTenImpressions} impressions`);

  if (o.totalImpressions === null || o.totalClicks === null) return 1;

  let mismatches = 0;
  const expectImpressions = arg("expect-impressions");
  const expectClicks = arg("expect-clicks");
  if (expectImpressions !== undefined) {
    const ok = Number(expectImpressions) === o.totalImpressions;
    console.log(`Search Console impressions ${expectImpressions}: ${ok ? "MATCH" : `MISMATCH (dashboard ${o.totalImpressions})`}`);
    if (!ok) mismatches++;
  }
  if (expectClicks !== undefined) {
    const ok = Number(expectClicks) === o.totalClicks;
    console.log(`Search Console clicks ${expectClicks}: ${ok ? "MATCH" : `MISMATCH (dashboard ${o.totalClicks})`}`);
    if (!ok) mismatches++;
  }
  return mismatches === 0 ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(err);
    process.exit(1);
  }
);
