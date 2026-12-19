import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { generateKeyPairSync } from "node:crypto";
import {
  calculateGscDateRange,
  clearGscApiCache,
  fetchGoogleSearchOverviewForDateRange,
  fetchLiveGoogleSearchOverview,
  getSafeGoogleSearchStatus,
  mapGoogleSearchAnalyticsResponse,
  queryGoogleSearchAnalyticsTotals,
  GSC_SEARCH_TYPE,
  GSC_TOP_ROWS_LIMIT,
} from "../apps/admin/src/lib/admin-data/google-search-console.js";

/*
 * Regression suite for the SEO reporting aggregation defect: property KPIs were
 * computed by summing the top 10 query rows (rowLimit: 10). For a window in
 * which Search Console recorded 19,586 impressions (1 to 16 December 2026),
 * the dashboard showed only the top-10 sum (340 impressions). KPIs must now
 * come from a separate ungrouped property-level request.
 */

const SITE = "https://ukcalc.jomovate.com/";
const ENCODED_SITE = encodeURIComponent(SITE);
const DEC_WINDOW = {
  startDate: "2026-12-01",
  endDate: "2026-12-16",
  label: "Custom (2026-12-01 to 2026-12-16)",
  dataLatencyNote: "test",
};

// Property-level aggregate exactly as Search Console reports it for the window.
const AGGREGATE_ROW = { clicks: 241, impressions: 19586, ctr: 241 / 19586, position: 18.34 };

// Ten query rows whose impressions sum to 340: the figure the defect reported.
const TOP_QUERY_ROWS = [60, 50, 45, 40, 35, 30, 25, 20, 20, 15].map((impressions, i) => ({
  keys: [`query ${i + 1}`],
  clicks: i < 4 ? 2 : 0,
  impressions,
  ctr: i < 4 ? 2 / impressions : 0,
  position: 5 + i,
}));
const TOP_PAGE_ROWS = [
  { keys: [`${SITE}calculators/personal-loan-calculator`], clicks: 40, impressions: 3100, ctr: 40 / 3100, position: 11.2 },
  { keys: [`${SITE}calculators/pcp-finance-calculator`], clicks: 22, impressions: 2400, ctr: 22 / 2400, position: 15.9 },
];

type Recorded = { url: string; body: any };

function mockSearchAnalytics(
  handlers: {
    totals?: (body: any) => Response;
    query?: (body: any) => Response;
    page?: (body: any) => Response;
  },
  recorded: Recorded[]
) {
  globalThis.fetch = (async (input: any, init?: any) => {
    const url = String(input);
    if (url.includes("oauth2.googleapis.com/token")) {
      return new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });
    }
    if (url.includes("searchAnalytics/query")) {
      const body = JSON.parse(String(init?.body || "{}"));
      recorded.push({ url, body });
      if (!body.dimensions) {
        return handlers.totals ? handlers.totals(body) : json({ rows: [AGGREGATE_ROW] });
      }
      if (body.dimensions[0] === "query") {
        return handlers.query ? handlers.query(body) : json({ rows: TOP_QUERY_ROWS });
      }
      if (body.dimensions[0] === "page") {
        return handlers.page ? handlers.page(body) : json({ rows: TOP_PAGE_ROWS });
      }
    }
    return new Response("Not Found", { status: 404 });
  }) as typeof fetch;
}

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), { status });
}

async function withMockedFetch(fn: () => Promise<void>) {
  const origFetch = globalThis.fetch;
  try {
    await fn();
  } finally {
    globalThis.fetch = origFetch;
  }
}

function withTestGscEnv(fn: () => Promise<void>) {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const origEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const origKey = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  const origFetch = globalThis.fetch;
  process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = "gsc-test@ukcalc-test.iam.gserviceaccount.com";
  process.env.GOOGLE_SERVICE_ACCOUNT_KEY = privateKey;
  clearGscApiCache();
  return fn().finally(() => {
    clearGscApiCache();
    globalThis.fetch = origFetch;
    if (origEmail === undefined) delete process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    else process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = origEmail;
    if (origKey === undefined) delete process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
    else process.env.GOOGLE_SERVICE_ACCOUNT_KEY = origKey;
  });
}

test("GSC property-level totals (aggregation defect regression)", async (t: any) => {
  await t.test("1. KPIs use the property aggregate (19,586 impressions), not the top-10 query sum (340)", async () => {
    const topTenSum = TOP_QUERY_ROWS.reduce((s, r) => s + r.impressions, 0);
    assert.strictEqual(topTenSum, 340, "fixture reproduces the defective figure");

    await withMockedFetch(async () => {
      const recorded: Recorded[] = [];
      mockSearchAnalytics({}, recorded);
      const o = await fetchGoogleSearchOverviewForDateRange("tok", SITE, DEC_WINDOW, "30d");

      assert.strictEqual(o.status, "CONNECTED");
      assert.strictEqual(o.totalImpressions, 19586);
      assert.notStrictEqual(o.totalImpressions, 340);
      assert.strictEqual(o.totalClicks, 241);
      assert.strictEqual(o.averageCtr, "1.2%"); // 241 / 19,586 = 1.23%
      assert.strictEqual(o.averagePosition, "18.3");

      // Top queries and top pages remain separate lists, unchanged
      assert.strictEqual(o.topQueries.length, 10);
      assert.strictEqual(o.topQueries[0].query, "query 1");
      assert.strictEqual(o.topQueries[0].impressions, 60);
      assert.strictEqual(o.topPages.length, 2);
      assert.strictEqual(o.topPages[0].page, `${SITE}calculators/personal-loan-calculator`);
    });
  });

  await t.test("2. Totals request is ungrouped and matches the dates, property and search type of the top-N requests", async () => {
    await withMockedFetch(async () => {
      const recorded: Recorded[] = [];
      mockSearchAnalytics({}, recorded);
      await fetchGoogleSearchOverviewForDateRange("tok", SITE, DEC_WINDOW, "30d");

      assert.strictEqual(recorded.length, 3, "totals + top queries + top pages");
      const [totals, queries, pages] = recorded;

      assert.strictEqual(totals.body.dimensions, undefined, "totals request must not group by any dimension");
      assert.strictEqual(totals.body.aggregationType, "byProperty");
      assert.strictEqual(totals.body.rowLimit, undefined);
      assert.strictEqual(totals.body.dimensionFilterGroups, undefined);
      assert.deepStrictEqual(queries.body.dimensions, ["query"]);
      assert.deepStrictEqual(pages.body.dimensions, ["page"]);
      assert.strictEqual(queries.body.rowLimit, GSC_TOP_ROWS_LIMIT);
      assert.strictEqual(pages.body.rowLimit, GSC_TOP_ROWS_LIMIT);

      for (const r of recorded) {
        assert.ok(r.url.includes(`/sites/${ENCODED_SITE}/searchAnalytics/query`), "same property for every request");
        assert.strictEqual(r.body.startDate, "2026-12-01");
        assert.strictEqual(r.body.endDate, "2026-12-16");
        assert.strictEqual(r.body.type, GSC_SEARCH_TYPE);
        assert.strictEqual(r.body.type, "web");
        assert.strictEqual(r.body.dataState, "final");
      }
    });
  });

  await t.test("3. Live overview (24h, 7d, 30d): totals window equals the reported window and the top-N windows", async () => {
    for (const period of ["24h", "7d", "30d"] as const) {
      await withTestGscEnv(async () => {
        const recorded: Recorded[] = [];
        mockSearchAnalytics({}, recorded);
        const o = await fetchLiveGoogleSearchOverview(period);
        const expected = calculateGscDateRange(period);

        assert.strictEqual(o.status, "CONNECTED");
        assert.strictEqual(o.totalImpressions, 19586);
        assert.strictEqual(o.dateRange.startDate, expected.startDate);
        assert.strictEqual(o.dateRange.endDate, expected.endDate);
        assert.strictEqual(recorded.length, 3);
        for (const r of recorded) {
          assert.strictEqual(r.body.startDate, o.dateRange.startDate, `${period} startDate`);
          assert.strictEqual(r.body.endDate, o.dateRange.endDate, `${period} endDate`);
          assert.strictEqual(r.body.type, "web");
        }
      });
    }
  });

  await t.test("4. Aggregate request failure: no partial totals are substituted and grouped requests are not sent", async () => {
    const cases: Array<{ status: number; expectedStatus: string }> = [
      { status: 503, expectedStatus: "UNAVAILABLE" },
      { status: 500, expectedStatus: "UNAVAILABLE" },
      { status: 429, expectedStatus: "RATE_LIMITED" },
      { status: 403, expectedStatus: "PERMISSION_DENIED" },
      { status: 401, expectedStatus: "AUTH_ERROR" },
      { status: 400, expectedStatus: "QUERY_ERROR" },
    ];
    for (const c of cases) {
      await withMockedFetch(async () => {
        const recorded: Recorded[] = [];
        mockSearchAnalytics({ totals: () => json({ error: { message: `HTTP ${c.status}` } }, c.status) }, recorded);
        const o = await fetchGoogleSearchOverviewForDateRange("tok", SITE, DEC_WINDOW, "30d");

        assert.strictEqual(o.status, c.expectedStatus, `HTTP ${c.status}`);
        assert.strictEqual(o.isConnected, false);
        assert.strictEqual(o.totalClicks, null);
        assert.strictEqual(o.totalImpressions, null);
        assert.strictEqual(o.averageCtr, null);
        assert.strictEqual(o.averagePosition, null);
        assert.strictEqual(o.topQueries.length, 0);
        assert.strictEqual(o.topPages.length, 0);
        assert.notStrictEqual(o.freshness?.freshnessStatus, "FRESH");
        assert.match(o.errorMessage || "", /Property totals request failed/);
        assert.strictEqual(o.dateRange.startDate, "2026-12-01", "failure keeps the requested window");
        assert.strictEqual(recorded.length, 1, "no grouped request is sent after the totals request fails");
      });
    }
  });

  await t.test("5. Aggregate network timeout and malformed aggregate responses report no totals", async () => {
    await withMockedFetch(async () => {
      globalThis.fetch = (async (input: any, init?: any) => {
        const body = JSON.parse(String(init?.body || "{}"));
        if (!body.dimensions) {
          const err = new Error("aborted");
          err.name = "AbortError";
          throw err;
        }
        return json({ rows: TOP_QUERY_ROWS });
      }) as typeof fetch;
      const o = await fetchGoogleSearchOverviewForDateRange("tok", SITE, DEC_WINDOW, "30d");
      assert.strictEqual(o.status, "UNAVAILABLE");
      assert.strictEqual(o.totalImpressions, null);
      assert.match(o.errorMessage || "", /timed out/);
    });

    const malformed: unknown[] = [
      "{not json",
      { rows: "nope" },
      { rows: [AGGREGATE_ROW, AGGREGATE_ROW] }, // more than one row
      { rows: [{ ...AGGREGATE_ROW, keys: ["uk tax"] }] }, // grouped row
      { rows: [{ clicks: "241", impressions: 19586, ctr: 0.01, position: 18 }] }, // non-numeric
      { rows: [{ clicks: 241, impressions: 19586, ctr: 0.01 }] }, // missing position
    ];
    for (const payload of malformed) {
      await withMockedFetch(async () => {
        const recorded: Recorded[] = [];
        mockSearchAnalytics(
          { totals: () => new Response(typeof payload === "string" ? payload : JSON.stringify(payload), { status: 200 }) },
          recorded
        );
        const o = await fetchGoogleSearchOverviewForDateRange("tok", SITE, DEC_WINDOW, "30d");
        assert.strictEqual(o.status, "UNAVAILABLE", JSON.stringify(payload));
        assert.strictEqual(o.errorCode, "MALFORMED_RESPONSE");
        assert.strictEqual(o.totalImpressions, null);
        assert.strictEqual(o.totalClicks, null);
        assert.strictEqual(o.isConnected, false);
      });
    }
  });

  await t.test("6. Empty aggregate (no rows) is genuine zero data, even if grouped rows are present", async () => {
    await withMockedFetch(async () => {
      const recorded: Recorded[] = [];
      mockSearchAnalytics({ totals: () => json({}), query: () => json({}), page: () => json({}) }, recorded);
      const o = await fetchGoogleSearchOverviewForDateRange("tok", SITE, DEC_WINDOW, "30d");
      assert.strictEqual(o.status, "CONNECTED");
      assert.match(o.statusLabel, /Zero Data/);
      assert.strictEqual(o.totalImpressions, 0);
      assert.strictEqual(o.totalClicks, 0);
      assert.strictEqual(o.averageCtr, "0.0%");
      assert.strictEqual(o.averagePosition, "0.0");
    });

    await withMockedFetch(async () => {
      globalThis.fetch = (async () => json({ rows: [] })) as typeof fetch;
      const r = await queryGoogleSearchAnalyticsTotals("tok", SITE, "2026-12-01", "2026-12-16");
      assert.deepStrictEqual(r.totals, { clicks: 0, impressions: 0, ctr: 0, position: 0 });
    });
  });

  await t.test("7. Totals succeed but a top-N request fails: verified totals kept, status DEGRADED", async () => {
    // Pages fail
    await withMockedFetch(async () => {
      const recorded: Recorded[] = [];
      mockSearchAnalytics({ page: () => json({ error: { message: "Backend error" } }, 503) }, recorded);
      const o = await fetchGoogleSearchOverviewForDateRange("tok", SITE, DEC_WINDOW, "30d");
      assert.strictEqual(o.status, "DEGRADED");
      assert.strictEqual(o.isConnected, false);
      assert.strictEqual(o.errorCode, "PARTIAL_FAILURE");
      assert.strictEqual(o.totalImpressions, 19586, "aggregate totals, not the 340 query sum");
      assert.strictEqual(o.topQueries.length, 10);
      assert.strictEqual(o.topPages.length, 0);
      assert.notStrictEqual(o.freshness?.freshnessStatus, "FRESH");
    });

    // Queries fail (pages are not requested)
    await withMockedFetch(async () => {
      const recorded: Recorded[] = [];
      mockSearchAnalytics({ query: () => json({ error: { message: "Quota" } }, 429) }, recorded);
      const o = await fetchGoogleSearchOverviewForDateRange("tok", SITE, DEC_WINDOW, "30d");
      assert.strictEqual(o.status, "DEGRADED");
      assert.strictEqual(o.errorCode, "RATE_LIMITED");
      assert.strictEqual(o.totalImpressions, 19586);
      assert.strictEqual(o.topQueries.length, 0);
      assert.strictEqual(recorded.length, 2, "page request skipped after query failure");
    });
  });

  await t.test("8. Reconciliation: dashboard KPIs equal the Search Console aggregate for identical periods", async () => {
    // Each fixture is the aggregate Search Console returns for that exact window.
    const windows = [
      { startDate: "2026-12-01", endDate: "2026-12-16", agg: AGGREGATE_ROW, ctr: "1.2%", pos: "18.3" },
      { startDate: "2026-11-19", endDate: "2026-12-16", agg: { clicks: 300, impressions: 24001, ctr: 300 / 24001, position: 19.06 }, ctr: "1.2%", pos: "19.1" },
      { startDate: "2026-12-10", endDate: "2026-12-16", agg: { clicks: 0, impressions: 5, ctr: 0, position: 42.0 }, ctr: "0.0%", pos: "42.0" },
    ];
    for (const w of windows) {
      await withMockedFetch(async () => {
        const recorded: Recorded[] = [];
        mockSearchAnalytics(
          {
            totals: (body) => {
              assert.strictEqual(body.startDate, w.startDate);
              assert.strictEqual(body.endDate, w.endDate);
              return json({ rows: [w.agg] });
            },
          },
          recorded
        );
        const range = { startDate: w.startDate, endDate: w.endDate, label: "custom", dataLatencyNote: "" };
        const o = await fetchGoogleSearchOverviewForDateRange("tok", SITE, range, "30d");
        assert.strictEqual(o.totalClicks, w.agg.clicks);
        assert.strictEqual(o.totalImpressions, w.agg.impressions);
        assert.strictEqual(o.averageCtr, w.ctr);
        assert.strictEqual(o.averagePosition, w.pos);
        assert.strictEqual(o.dateRange.startDate, w.startDate);
        assert.strictEqual(o.dateRange.endDate, w.endDate);
        assert.strictEqual(o.reportingQuery?.searchType, "web");
        assert.strictEqual(o.reportingQuery?.totalsSource, "PROPERTY_AGGREGATE");
      });
    }
  });

  await t.test("9. Mapper never derives KPIs from grouped rows; safe status exposes reporting metadata without secrets", () => {
    const totals = { clicks: 241, impressions: 19586, ctr: 241 / 19586, position: 18.34 };
    const mapped = mapGoogleSearchAnalyticsResponse(totals, TOP_QUERY_ROWS, TOP_PAGE_ROWS, SITE, "30d", DEC_WINDOW);
    assert.strictEqual(mapped.totalImpressions, 19586);
    assert.strictEqual(mapped.totalClicks, 241);

    // Totals of zero stay zero even when grouped rows contain values
    const zero = mapGoogleSearchAnalyticsResponse({ clicks: 0, impressions: 0, ctr: 0, position: 0 }, TOP_QUERY_ROWS, [], SITE, "30d", DEC_WINDOW);
    assert.strictEqual(zero.totalImpressions, 0);

    const safe = getSafeGoogleSearchStatus(mapped);
    assert.strictEqual(safe.reportingQuery.searchType, "web");
    assert.strictEqual(safe.reportingQuery.totalsAggregationType, "byProperty");
    const serialised = JSON.stringify(safe);
    assert.strictEqual(serialised.includes("PRIVATE KEY"), false);
    assert.strictEqual(serialised.includes("access_token"), false);
  });

  await t.test("10. Mobile layout: canonical-host card wraps long values and the reporting window wraps cleanly", () => {
    const root = process.cwd();
    const card = readFileSync(join(root, "apps/admin/src/components/ui/MetricCard.tsx"), "utf8");
    assert.ok(card.includes("min-w-0"), "grid children must be allowed to shrink below content width");
    assert.ok(card.includes("[overflow-wrap:anywhere]"), "long unbroken values must wrap");
    assert.ok(card.includes("flex-wrap"), "footer (subtext + source) must wrap on narrow cards");
    assert.ok(card.includes("text-xl sm:text-2xl"), "value text scales down on mobile");

    const seo = readFileSync(join(root, "apps/admin/src/app/seo/page.tsx"), "utf8");
    assert.match(seo, /label="Canonical Host"\s+value="ukcalc\.jomovate\.com"\s+longValue/);
    assert.ok(seo.includes('<span className="whitespace-nowrap">\n                <time dateTime={gsc.dateRange.startDate}>'), "date range kept together on one line");
    assert.ok(seo.includes("flex flex-wrap items-center gap-x-2 gap-y-1 font-mono"), "reporting window row wraps between segments");
    assert.ok(seo.includes("Search type:"), "search type shown for reconciliation with the Search Console UI");
  });
});
