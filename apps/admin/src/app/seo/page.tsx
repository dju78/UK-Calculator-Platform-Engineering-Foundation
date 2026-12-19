import React from "react";
import Link from "next/link";
import { AdminLayout } from "../../components/layout/AdminLayout";
import { MetricCard } from "../../components/ui/MetricCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import {
  getAdminSEOOverview,
  getAdminGoogleSearchOverview,
  getAdminGscIndexMonitoring,
  getLatestImportedGscCoverageReport,
  SearchConsolePeriod,
} from "../../lib/admin-data/index";

export default async function SEOPage({
  searchParams,
}: {
  searchParams?: Promise<{ period?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const period: SearchConsolePeriod =
    params.period === "24h" || params.period === "7d" || params.period === "30d"
      ? params.period
      : "30d";

  const seo = getAdminSEOOverview();
  const [gsc, indexMonitoring] = await Promise.all([
    getAdminGoogleSearchOverview(period),
    getAdminGscIndexMonitoring(),
  ]);
  const importedCoverage = getLatestImportedGscCoverageReport();

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Search & SEO Readiness</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              IndexNow protocol integration, Google organic search performance, sitemap routing, and metadata coverage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-xs font-mono text-slate-500">Target Host:</span>
            <span className="text-xs font-mono font-bold text-slate-900 bg-white border border-slate-300 px-2 py-1 rounded max-w-full [overflow-wrap:anywhere]">
              {seo.canonicalDomain}
            </span>
          </div>
        </div>

        {/* Top Summary Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetricCard
            label="Canonical Host"
            value="ukcalc.jomovate.com"
            longValue
            subtext="Single origin canonical URL derivation"
            source="site.ts"
          />
          <MetricCard
            label="Sitemap Routes"
            value={`${seo.sitemapEntryCount} URLs`}
            subtext="Home, calculators, categories, legal"
            source="sitemap.xml (derived)"
          />
          <MetricCard
            label="IndexNow Protocol"
            value={seo.indexNow.statusLabel}
            subtext="Real-time search notification"
            statusBadge={
              seo.indexNow.status === "CONFIGURED"
                ? "Verified"
                : (seo.indexNow.status === "PARTIAL" ? "Warning" : "Not available")
            }
            source="IndexNow 1.0"
          />
          <MetricCard
            label="Metadata Coverage"
            value={seo.metadataCoverage.coverageComplete ? "100% Verified" : "Audit Incomplete"}
            subtext={`${seo.metadataCoverage.totalCalculators} calculators + ${seo.metadataCoverage.totalCategories} categories`}
            statusBadge={seo.metadataCoverage.coverageComplete ? "PASS" : "WARN"}
            source="SEO Audit"
          />
        </div>

        {/* Section: Google Organic Search Performance */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-slate-900">Google Organic Search Performance</h2>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-semibold">
                  API-Derived
                </span>
                <StatusBadge
                  status={
                    gsc.status === "CONNECTED"
                      ? "Connected"
                      : gsc.status === "ZERO_DATA"
                      ? "Connected (Zero Data)"
                      : gsc.status === "AUTH_ERROR"
                      ? "Auth Error"
                      : gsc.status === "PERMISSION_DENIED"
                      ? "Access Denied"
                      : gsc.status === "RATE_LIMITED"
                      ? "Rate Limited"
                      : gsc.status === "QUERY_ERROR"
                      ? "Query Error"
                      : gsc.status === "DEGRADED"
                      ? "Warning"
                      : gsc.status === "UNAVAILABLE"
                      ? "Unavailable"
                      : "Not configured"
                  }
                />
                {gsc.freshness && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${
                      gsc.freshness.freshnessStatus === "FRESH"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : gsc.freshness.freshnessStatus === "STALE"
                        ? "bg-rose-50 text-rose-800 border-rose-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    Freshness: {gsc.freshness.freshnessLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Official organic search traffic metrics via Google Search Console Search Analytics API (webmasters.readonly). Runs on-demand on admin load (15-min TTL cache).
              </p>
            </div>

            {/* Time Period Filter Switcher */}
            <div className="flex flex-wrap items-center gap-1 self-start sm:self-auto sm:shrink-0 bg-slate-100 p-1 rounded-lg border border-slate-200">
              <Link
                href="/seo?period=24h"
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  period === "24h"
                    ? "bg-white text-slate-900 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Latest 24h
              </Link>
              <Link
                href="/seo?period=7d"
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  period === "7d"
                    ? "bg-white text-slate-900 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Last 7 Days
              </Link>
              <Link
                href="/seo?period=30d"
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  period === "30d"
                    ? "bg-white text-slate-900 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Last 28 Days
              </Link>
            </div>
          </div>

          {/* Reporting Window & Latency Notice */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 bg-slate-50 px-3 py-2 rounded border border-slate-200 text-xs min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-slate-700 min-w-0">
              <span className="font-semibold text-slate-900 whitespace-nowrap">Finalized Window:</span>
              <span className="whitespace-nowrap">
                <time dateTime={gsc.dateRange.startDate}>{gsc.dateRange.startDate}</time>
                {" to "}
                <time dateTime={gsc.dateRange.endDate}>{gsc.dateRange.endDate}</time>
              </span>
              <span className="text-slate-400 min-w-0 [overflow-wrap:anywhere]">• Property: {gsc.propertyUrl}</span>
              <span className="text-slate-400 whitespace-nowrap">• Search type: {(gsc.reportingQuery?.searchType ?? "web") === "web" ? "Web" : gsc.reportingQuery?.searchType}</span>
            </div>
            <div className="self-start lg:self-auto text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              ⏱ 2-3 Day Search Console Reporting Latency
            </div>
          </div>

          {/* Top Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricCard
              label="Organic Clicks"
              value={gsc.totalClicks !== null ? gsc.totalClicks.toLocaleString() : "Not available"}
              subtext={gsc.status === "CONNECTED" ? "Google search clicks" : gsc.statusLabel}
              source="Google Search Console"
            />
            <MetricCard
              label="Total Impressions"
              value={gsc.totalImpressions !== null ? gsc.totalImpressions.toLocaleString() : "Not available"}
              subtext={gsc.status === "CONNECTED" ? "SERP visibility" : gsc.statusLabel}
              source="Google Search Console"
            />
            <MetricCard
              label="Average CTR"
              value={gsc.averageCtr || "Not available"}
              subtext={gsc.status === "CONNECTED" ? "Click-through rate" : gsc.statusLabel}
              source="Google Search Console"
            />
            <MetricCard
              label="Average Position"
              value={gsc.averagePosition || "Not available"}
              subtext={gsc.status === "CONNECTED" ? "Mean ranking position" : gsc.statusLabel}
              source="Google Search Console"
            />
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            KPI totals come from a separate property-level Search Console request for the same window, property and search type. The tables below list the top {gsc.reportingQuery?.topRowsLimit ?? 10} queries and pages only and exclude anonymised queries, so their rows will not add up to the totals.
          </p>

          {/* Status Diagnostic Callouts */}
          {gsc.status === "NOT_CONFIGURED" && (
            <div className="p-3.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                Google Search Console API Integration (Optional / Free)
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                To connect live organic clicks, impressions, and keyword queries, provision a read-only Google Cloud service account with the <span className="font-mono font-medium">webmasters.readonly</span> scope and configure <span className="font-mono font-medium">GOOGLE_SERVICE_ACCOUNT_EMAIL</span> and <span className="font-mono font-medium">GOOGLE_SERVICE_ACCOUNT_KEY</span> in Vercel environment variables.
              </p>
            </div>
          )}

          {gsc.status === "PERMISSION_DENIED" && (
            <div className="p-3.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1.5">
              <div className="font-semibold text-rose-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                Search Console Property Access Required (HTTP 403)
              </div>
              <p className="text-[11px] text-rose-800 leading-relaxed">
                {gsc.errorMessage || "The configured Google Service Account does not have access to the Search Console property."}
              </p>
              <p className="text-[11px] text-rose-700">
                To fix: Open Google Search Console → Settings → Users and permissions → Add user → Enter your service account email with <strong>Read</strong> (Restricted) permission.
              </p>
            </div>
          )}

          {gsc.status === "AUTH_ERROR" && (
            <div className="p-3.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1.5">
              <div className="font-semibold text-rose-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                Google OAuth2 Authentication Failed
              </div>
              <p className="text-[11px] text-rose-800 leading-relaxed">
                {gsc.errorMessage || "The private key or client email was rejected by Google OAuth2 token exchange."}
              </p>
              <p className="text-[11px] text-rose-700">
                Verify that <span className="font-mono font-medium">GOOGLE_SERVICE_ACCOUNT_KEY</span> contains the complete valid RSA private key with newline formatting.
              </p>
            </div>
          )}

          {gsc.status === "RATE_LIMITED" && (
            <div className="p-3.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
              <div className="font-semibold text-amber-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-600" />
                Search Console API Rate Limit Exceeded (HTTP 429)
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Google Search Console API quota has temporarily been reached. Responses are cached for 5 minutes to prevent recurring throttling.
              </p>
            </div>
          )}

          {gsc.status === "CONNECTED" && gsc.totalImpressions === 0 && gsc.totalClicks === 0 && (
            <div className="p-3 rounded bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
              <div className="font-semibold text-blue-950">
                Connected Successfully (No Clicks or Impressions in Selected Period)
              </div>
              <p className="text-[11px] text-blue-800 leading-relaxed">
                Google Search Console API query succeeded, but zero organic search impressions were recorded between {gsc.dateRange.startDate} and {gsc.dateRange.endDate}.
              </p>
            </div>
          )}

          {/* Search Performance Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
            {/* Top Queries */}
            <div className="border border-slate-200 rounded overflow-hidden">
              <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                <span>Top Search Queries</span>
                <span className="text-[11px] font-mono text-slate-500 font-normal">
                  {gsc.topQueries.length} {gsc.topQueries.length === 1 ? "query" : "queries"}
                </span>
              </div>
              <div className="overflow-x-auto table-scrollbar">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50/50 text-slate-600 font-semibold text-[11px]">
                    <tr>
                      <th scope="col" className="px-3 py-2">Query</th>
                      <th scope="col" className="px-3 py-2 text-right">Clicks</th>
                      <th scope="col" className="px-3 py-2 text-right">Impressions</th>
                      <th scope="col" className="px-3 py-2 text-right">CTR</th>
                      <th scope="col" className="px-3 py-2 text-right">Pos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {gsc.topQueries.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                          {gsc.status === "CONNECTED"
                            ? "No search queries recorded in this period."
                            : gsc.errorMessage || "Not available (GSC not connected)."}
                        </td>
                      </tr>
                    ) : (
                      gsc.topQueries.map((q) => (
                        <tr key={q.query} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-medium text-slate-900">{q.query}</td>
                          <td className="px-3 py-2 text-right font-mono">{q.clicks.toLocaleString()}</td>
                          <td className="px-3 py-2 text-right font-mono">{q.impressions.toLocaleString()}</td>
                          <td className="px-3 py-2 text-right font-mono">{q.ctr}</td>
                          <td className="px-3 py-2 text-right font-mono">{q.position}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Landing Pages */}
            <div className="border border-slate-200 rounded overflow-hidden">
              <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                <span>Top Organic Landing Pages</span>
                <span className="text-[11px] font-mono text-slate-500 font-normal">
                  {gsc.topPages.length} {gsc.topPages.length === 1 ? "page" : "pages"}
                </span>
              </div>
              <div className="overflow-x-auto table-scrollbar">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50/50 text-slate-600 font-semibold text-[11px]">
                    <tr>
                      <th scope="col" className="px-3 py-2">Landing URL</th>
                      <th scope="col" className="px-3 py-2 text-right">Clicks</th>
                      <th scope="col" className="px-3 py-2 text-right">Impressions</th>
                      <th scope="col" className="px-3 py-2 text-right">CTR</th>
                      <th scope="col" className="px-3 py-2 text-right">Pos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {gsc.topPages.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                          {gsc.status === "CONNECTED"
                            ? "No landing page data recorded in this period."
                            : gsc.errorMessage || "Not available (GSC not connected)."}
                        </td>
                      </tr>
                    ) : (
                      gsc.topPages.map((p) => (
                        <tr key={p.page} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono text-slate-900 truncate max-w-[200px]" title={p.page}>
                            {p.page}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">{p.clicks.toLocaleString()}</td>
                          <td className="px-3 py-2 text-right font-mono">{p.impressions.toLocaleString()}</td>
                          <td className="px-3 py-2 text-right font-mono">{p.ctr}</td>
                          <td className="px-3 py-2 text-right font-mono">{p.position}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Section: Automated URL-Level Index Monitoring (URL Inspection & Sitemaps API) */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-slate-900">URL-Level Index Monitoring (Priority Calculators)</h2>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-semibold">
                  API-Derived
                </span>
                <StatusBadge
                  status={
                    indexMonitoring.status === "CONNECTED"
                      ? "Connected"
                      : indexMonitoring.status === "DEGRADED"
                      ? "Warning"
                      : indexMonitoring.status === "RATE_LIMITED"
                      ? "Rate Limited"
                      : indexMonitoring.status === "AUTH_ERROR"
                      ? "Auth Error"
                      : indexMonitoring.status === "PERMISSION_DENIED"
                      ? "Access Denied"
                      : indexMonitoring.status === "UNAVAILABLE"
                      ? "Unavailable"
                      : "Not configured"
                  }
                />
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${
                    indexMonitoring.freshness.freshnessStatus === "FRESH"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : indexMonitoring.freshness.freshnessStatus === "STALE" || indexMonitoring.freshness.freshnessStatus === "UNAVAILABLE"
                      ? "bg-rose-50 text-rose-800 border-rose-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {indexMonitoring.freshness.freshnessLabel}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                On-demand per-URL inspection via Google Search Console URL Inspection API and Sitemaps API (webmasters.readonly, 60-min TTL cache, capped at 10 URLs/run; not scheduled via cron).
              </p>
            </div>
            <div className="text-xs font-mono text-slate-600 bg-slate-50 px-2.5 py-1 rounded border border-slate-200">
              Last Sync: <span className="font-semibold text-slate-900">{indexMonitoring.lastUpdated}</span>
            </div>
          </div>

          {!indexMonitoring.isConnected && indexMonitoring.inspections.length === 0 ? (
            <div className="p-3.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <div className="font-semibold text-slate-900">{indexMonitoring.statusLabel}</div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {indexMonitoring.errorMessage || "URL Inspection API requires an authorised Google Service Account with Read permission on the Search Console property. Live indexing results are never fabricated."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {indexMonitoring.status === "DEGRADED" && indexMonitoring.errorMessage && (
                <div className="p-3 rounded bg-amber-50 border border-amber-200 text-xs text-amber-950">
                  <span className="font-bold">{indexMonitoring.statusLabel}:</span> {indexMonitoring.errorMessage}
                </div>
              )}
              {indexMonitoring.sitemaps.length > 0 && (
                <div className="border border-slate-200 rounded overflow-hidden">
                  <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                    <span>Submitted Sitemaps (Sitemaps API)</span>
                    <span className="text-[10px] font-normal normal-case text-slate-500">
                      Note: Google deprecated Sitemaps API contents[].indexed; use URL Inspection below for index status.
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50/50 text-slate-600 font-semibold text-[11px]">
                        <tr>
                          <th scope="col" className="px-3 py-2">Sitemap URL</th>
                          <th scope="col" className="px-3 py-2 text-right">Submitted URLs</th>
                          <th scope="col" className="px-3 py-2">Last Downloaded</th>
                          <th scope="col" className="px-3 py-2 text-right">Errors / Warnings</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {indexMonitoring.sitemaps.map((sm) => (
                          <tr key={sm.path}>
                            <td className="px-3 py-2 font-mono text-slate-900">{sm.path}</td>
                            <td className="px-3 py-2 text-right font-mono">{sm.submittedUrls ?? "—"}</td>
                            <td className="px-3 py-2 font-mono text-slate-600">{sm.lastDownloaded || "Pending"}</td>
                            <td className="px-3 py-2 text-right font-mono">{sm.errors} / {sm.warnings}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="border border-slate-200 rounded overflow-hidden">
                <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Priority URL Inspection Results
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50/50 text-slate-600 font-semibold text-[11px]">
                      <tr>
                        <th scope="col" className="px-3 py-2">Page</th>
                        <th scope="col" className="px-3 py-2">Verdict</th>
                        <th scope="col" className="px-3 py-2">Coverage State</th>
                        <th scope="col" className="px-3 py-2">Last Crawl</th>
                        <th scope="col" className="px-3 py-2">Google Canonical</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {indexMonitoring.inspections.map((item) => (
                        <tr key={item.url} className="hover:bg-slate-50">
                          <td className="px-3 py-2">
                            <div className="font-semibold text-slate-900">{item.label}</div>
                            <div className="font-mono text-[11px] text-slate-500">{item.path}</div>
                          </td>
                          <td className="px-3 py-2 font-mono font-semibold">{item.verdict}</td>
                          <td className="px-3 py-2 text-slate-700">{item.coverageState}</td>
                          <td className="px-3 py-2 font-mono text-slate-500">{item.lastCrawlTime || "Never"}</td>
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-600 truncate max-w-[200px]" title={item.googleCanonical || ""}>
                            {item.googleCanonical || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Google Search Console — Imported Coverage Report (Separated from API) */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-slate-900">Google Search Console — Current Imported Coverage Report</h2>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300 font-semibold">
                  Imported Coverage Report (Non-API)
                </span>
                <span
                  className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border font-semibold ${
                    importedCoverage.freshness.isStale
                      ? "bg-rose-50 text-rose-800 border-rose-200"
                      : "bg-emerald-50 text-emerald-800 border-emerald-200"
                  }`}
                >
                  Dataset: {importedCoverage.datasetDate} ({importedCoverage.freshness.freshnessLabel})
                </span>
                {importedCoverage.isIndexationStalled && (
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold">
                    STALLED INDEXATION ({importedCoverage.stalledDays}d since {importedCoverage.indexedStuckSince})
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Current exported GSC coverage report (Dataset: {importedCoverage.datasetDate} • Captured: {importedCoverage.capturedDate} • Indexed count unchanged at {importedCoverage.indexedCount} since {importedCoverage.indexedStuckSince}).
              </p>
            </div>
            <div className="text-xs font-mono text-slate-600 bg-slate-50 px-2.5 py-1 rounded border border-slate-200">
              Source: <span className="font-semibold text-slate-900">{importedCoverage.source}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <MetricCard
              label="Known URLs"
              value={importedCoverage.knownUrls.toLocaleString()}
              subtext="Total URLs in GSC report"
              source="Imported GSC Report"
            />
            <MetricCard
              label="Indexed Pages"
              value={importedCoverage.indexedCount.toLocaleString()}
              subtext={`Stuck since ${importedCoverage.indexedStuckSince}`}
              statusBadge="Warning"
              source="Imported GSC Report"
            />
            <MetricCard
              label="Discovered – Not Indexed"
              value={importedCoverage.discoveredNotIndexedCount.toLocaleString()}
              subtext="Awaiting crawl / quality gate"
              source="Imported GSC Report"
            />
            <MetricCard
              label="Crawled – Not Indexed"
              value={importedCoverage.crawledNotIndexedCount.toLocaleString()}
              subtext="Crawled, excluded from index"
              source="Imported GSC Report"
            />
            <MetricCard
              label="Alternate Canonical"
              value={importedCoverage.alternateCanonicalCount.toLocaleString()}
              subtext="Non-canonical URL variants"
              source="Imported GSC Report"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-amber-50/80 px-3.5 py-2.5 rounded border border-amber-200 text-xs text-amber-950">
            <div>
              <span className="font-bold">Imported Performance Export:</span>{" "}
              {importedCoverage.searchPerformanceSummary.impressions.toLocaleString()} impressions,{" "}
              {importedCoverage.searchPerformanceSummary.clicks.toLocaleString()} clicks (CTR{" "}
              {importedCoverage.searchPerformanceSummary.ctr}). {importedCoverage.searchPerformanceSummary.note}
            </div>
          </div>
        </div>

        {/* Historical Baseline Snapshot (28 August 2026 — Archived for Comparison Only) */}
        <div className="bg-slate-50/70 rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-slate-800">Historical Baseline Snapshot (28 August 2026 — Archived)</h2>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                  Archived Baseline (Superseded by {importedCoverage.datasetDate})
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Historical August 2026 baseline retained for trend comparison only (27 indexed → {importedCoverage.indexedCount} indexed in {importedCoverage.datasetDate} report).
              </p>
            </div>
            <div className="text-xs font-mono text-slate-600 bg-slate-50 px-2.5 py-1 rounded border border-slate-200">
              Source: <span className="font-semibold text-slate-900">Search Console snapshot</span>
            </div>
          </div>

          {/* Data Provenance & Freshness Notice */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-blue-50/70 px-3.5 py-2.5 rounded border border-blue-200 text-xs">
            <div className="text-blue-950 font-medium leading-relaxed">
              <span className="font-bold">Data Provenance:</span> Observed from Google Search Console property report. Figures represent Google-reported indexing status, strictly separated from internal technical SEO verification.
            </div>
            <div className="text-[11px] font-mono text-blue-900 bg-white px-2 py-0.5 rounded border border-blue-200 whitespace-nowrap">
              Updated: {seo.gscIndexingSnapshot.datasetDate}
            </div>
          </div>

          {/* Snapshot Summary Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricCard
              label="Indexed Pages"
              value={seo.gscIndexingSnapshot.indexedCount.toLocaleString()}
              subtext="Confirmed in Google Search index"
              statusBadge="Verified"
              source="Search Console snapshot"
            />
            <MetricCard
              label="Not Indexed"
              value={seo.gscIndexingSnapshot.notIndexedCount.toLocaleString()}
              subtext="Queued / Excluded by Google"
              statusBadge="Warning"
              source="Search Console snapshot"
            />
            <MetricCard
              label="Discovered Queue"
              value={seo.gscIndexingSnapshot.exclusionReasons[0]?.count.toLocaleString() || "260"}
              subtext="Discovered – currently not indexed"
              source="Search Console snapshot"
            />
            <MetricCard
              label="Validation Status"
              value="In Progress"
              subtext={`${seo.gscIndexingSnapshot.validation.failuresCount} failures shown (Started ${seo.gscIndexingSnapshot.validation.startedDate})`}
              statusBadge="In Progress"
              source="Search Console snapshot"
            />
          </div>

          {/* Exclusion Reasons Breakdown Table */}
          <div className="border border-slate-200 rounded overflow-hidden">
            <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
              <span>Google Search Console Exclusion Breakdown</span>
              <span className="text-[11px] font-mono text-slate-500 font-normal">
                {seo.gscIndexingSnapshot.notIndexedCount} total excluded URLs
              </span>
            </div>
            <div className="overflow-x-auto table-scrollbar">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50/50 text-slate-600 font-semibold text-[11px]">
                  <tr>
                    <th scope="col" className="px-3 py-2">Exclusion Reason</th>
                    <th scope="col" className="px-3 py-2 text-right">Impacted URLs</th>
                    <th scope="col" className="px-3 py-2 text-center">Last Crawled</th>
                    <th scope="col" className="px-3 py-2 text-center">Status</th>
                    <th scope="col" className="px-3 py-2">Description / Guidance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {seo.gscIndexingSnapshot.exclusionReasons.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{item.reason}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">
                        {item.count.toLocaleString()}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-slate-500">
                        {item.lastCrawled || "N/A"}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                          item.status === "VALIDATION_IN_PROGRESS"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}>
                          {item.statusLabel}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 text-xs leading-relaxed max-w-md">
                        {item.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Practical Indexing Analysis & Operational Guidance */}
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <span>🔍 Indexing Analysis: &ldquo;Discovered – currently not indexed&rdquo;</span>
            </div>
            <p className="text-slate-700 leading-relaxed">
              {seo.gscIndexingSnapshot.analysis.discoveredNotIndexedExplanation}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="p-3 bg-white rounded border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900 text-[11px] uppercase tracking-wider text-emerald-800">
                  ✓ Recommended Operational Actions
                </div>
                <ul className="space-y-1 text-slate-700 list-disc list-inside text-[11px] leading-relaxed">
                  {seo.gscIndexingSnapshot.analysis.recommendedActions.map((act, i) => (
                    <li key={i}>{act}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3 bg-white rounded border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900 text-[11px] uppercase tracking-wider text-amber-800">
                  ⚠ Safeguards & Operational Cautions
                </div>
                <ul className="space-y-1 text-slate-700 list-disc list-inside text-[11px] leading-relaxed">
                  {seo.gscIndexingSnapshot.analysis.cautions.map((cau, i) => (
                    <li key={i}>{cau}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* IndexNow Integration Panel */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">IndexNow Protocol Configuration</h2>
                <StatusBadge
                  status={
                    seo.indexNow.status === "CONFIGURED"
                      ? "Verified"
                      : (seo.indexNow.status === "PARTIAL" ? "Warning" : "Not available")
                  }
                />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Instant search engine indexation notifications for Bing, Yandex, Naver, and Seznam.
              </p>
            </div>
            <div className="text-xs font-mono text-slate-500 bg-slate-50 px-2 py-1 rounded border border-slate-200">
              Doc: {seo.indexNow.documentationPath}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-slate-500 font-medium">IndexNow Endpoint</div>
              <div className="font-mono text-slate-900 font-semibold">{seo.indexNow.endpoint}</div>
            </div>
            <div className="p-3 rounded bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-slate-500 font-medium">Verification Key (Masked)</div>
              <div className="font-mono text-slate-900 font-semibold truncate">
                {seo.indexNow.maskedKey ? `Key: ${seo.indexNow.maskedKey}` : (seo.indexNow.keyFileName || "Not configured")}
              </div>
            </div>
            <div className="p-3 rounded bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-slate-500 font-medium">Public Key Location</div>
              <div className="font-mono text-blue-600 font-semibold truncate">
                {seo.indexNow.keyLocation ? (
                  <a href={seo.indexNow.keyLocation} target="_blank" rel="noreferrer" className="hover:underline">
                    {seo.indexNow.keyLocation} ↗
                  </a>
                ) : (
                  <span className="text-slate-400">Unavailable</span>
                )}
              </div>
            </div>
          </div>

          <div className="p-3 rounded bg-slate-900 text-slate-100 font-mono text-xs space-y-1.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              CLI Submission Command
            </div>
            <div className="text-emerald-400 font-bold select-all">
              npm run indexnow -- https://ukcalc.jomovate.com/
            </div>
            <div className="text-[11px] text-slate-400">
              Validates canonical host, strips query parameters (privacy safe), rejects embed/private paths.
            </div>
          </div>
        </div>

        {/* Metadata & Canonical Coverage Audit */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Metadata & Canonical Coverage Audit (Measured)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded bg-slate-50 border border-slate-200">
              <div className="text-slate-500 font-medium">Calculator Canonical URLs</div>
              <div className="text-base font-bold text-slate-900 font-mono mt-1">
                {seo.metadataCoverage.withCanonical} / {seo.metadataCoverage.totalCalculators}
              </div>
              <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                {seo.metadataCoverage.withCanonical === seo.metadataCoverage.totalCalculators ? "100% valid slug routes" : "Missing slug detected"}
              </div>
            </div>
            <div className="p-3 rounded bg-slate-50 border border-slate-200">
              <div className="text-slate-500 font-medium">Category Metadata & Summaries</div>
              <div className="text-base font-bold text-slate-900 font-mono mt-1">
                {seo.metadataCoverage.categoriesWithMetadata} / {seo.metadataCoverage.totalCategories}
              </div>
              <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                {seo.metadataCoverage.categoriesWithMetadata === seo.metadataCoverage.totalCategories ? "All categories mapped" : "Incomplete category metadata"}
              </div>
            </div>
            <div className="p-3 rounded bg-slate-50 border border-slate-200">
              <div className="text-slate-500 font-medium">Schema.org Structured Data</div>
              <div className="text-base font-bold text-slate-900 font-mono mt-1">
                {seo.metadataCoverage.withSchemaApplicationCategory} / {seo.metadataCoverage.totalCalculators}
              </div>
              <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                {seo.metadataCoverage.withSchemaApplicationCategory === seo.metadataCoverage.totalCalculators ? "100% ApplicationCategory typed" : "Untyped categories found"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}