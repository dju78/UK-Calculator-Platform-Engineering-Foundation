import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { generateKeyPairSync } from "node:crypto";
import {
  PRIORITY_SEO_METADATA,
  getCalculatorSEOMetadata,
} from "../apps/web/src/lib/calculator-seo-metadata.js";
import {
  evaluateDataFreshness,
  fetchLiveGoogleSearchOverview,
  fetchGoogleSearchSitemaps,
  getAdminGscIndexMonitoring,
  queryGoogleSearchAnalyticsAdvanced,
  clearGscApiCache,
  computeIndexationStall,
  PRIORITY_INSPECTION_URLS,
} from "../apps/admin/src/lib/admin-data/google-search-console.js";
import { PRIORITY_FALLBACK_CONTENT } from "../apps/web/src/lib/calculator-fallback-content.js";
import { calculatorRegistry } from "../packages/calculator-registry/src/index.js";
import { calculate } from "../packages/calculation-engine/src/engine.js";
import { getCalculatorGuide } from "../packages/calculator-content/src/index.js";

const tokenOk = () => new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });

const rootDir = process.cwd();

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

test("Technical SEO Audit & Authorised GSC API Integration Suite", async (t: any) => {
  await t.test("1. Priority calculators (Personal Loan, PCP Finance, Fuel Cost, Retirement Income) have optimised metadata", () => {
    const priorityIds = ["FIN-002", "AUT-003", "AUT-006", "PEN-007"];

    for (const id of priorityIds) {
      const calc = calculatorRegistry.find((c) => c.id === id);
      assert.ok(calc, `${id} must exist in calculator registry`);
      assert.ok(PRIORITY_SEO_METADATA[id], `${id} must be configured in PRIORITY_SEO_METADATA`);

      const meta = getCalculatorSEOMetadata(calc);
      assert.ok(meta.title.length <= 70, `Title for ${id} should not exceed 70 chars (got ${meta.title.length}: ${meta.title})`);
      assert.ok(meta.description.length >= 110 && meta.description.length <= 165, `Description for ${id} should be 110-165 chars (got ${meta.description.length})`);
    }
  });

  await t.test("2. Priority fallback content (FIN-002, AUT-003) uses only claims verified against legislation.gov.uk", () => {
    const fin = PRIORITY_FALLBACK_CONTENT["FIN-002"];
    const pcp = PRIORITY_FALLBACK_CONTENT["AUT-003"];
    assert.ok(fin && pcp);
    const all = JSON.stringify(PRIORITY_FALLBACK_CONTENT);

    // Verified statements are present
    assert.ok(all.includes("section 94"));
    assert.ok(all.includes("section 95A"));
    assert.ok(all.includes("£8,000"));
    assert.ok(all.includes("section 99"));
    assert.ok(all.includes("section 100"));
    assert.ok(all.includes("'total price'"));
    assert.ok(all.includes("at any time before the final payment falls due"));

    // Unverified / inaccurate statements were removed
    assert.strictEqual(all.includes("CONC 3.5.7R"), false, "CONC rule number could not be verified");
    assert.strictEqual(all.includes("51%"), false, "51% representative APR claim could not be verified");
    assert.strictEqual(all.includes("58 days"), false, "58-day figure does not appear in the 2004 Regulations");
    assert.strictEqual(all.includes("Total Amount Payable"), false, "s.100 uses 'total price', and 50% is a liability measure not a precondition");
    assert.strictEqual(/excess mileage charges depending on contract terms/i.test(all), false);

    // Every priority guide cites primary sources
    for (const content of [fin, pcp]) {
      assert.ok(content.sources.length > 0);
      for (const src of content.sources) assert.ok(src.url.startsWith("https://www.legislation.gov.uk/"));
    }

    const fallbackFile = readFileSync(
      join(rootDir, "apps/web/src/components/calculators/CalculatorFallbackGuide.tsx"),
      "utf8"
    );
    assert.ok(fallbackFile.includes("Worked example"));
    assert.ok(fallbackFile.includes("Inputs explained"));
    assert.strictEqual(fallbackFile.includes("to include it in the calculation"), false, "repetitive filler removed");
    assert.strictEqual(fallbackFile.includes("verified against independent benchmark test cases"), false);
  });

  await t.test("2b. Priority fallback worked-example figures match the calculation engine", async () => {
    for (const [id, content] of Object.entries(PRIORITY_FALLBACK_CONTENT)) {
      const result = await calculate(id, content.workedExample.engineInputs as any, { now: new Date("2026-12-18T12:00:00Z") });
      for (const out of content.workedExample.outputs) {
        assert.strictEqual(result.outputs[out.key], out.value, `${id} ${out.key}: guide says ${out.value}, engine returns ${String(result.outputs[out.key])}`);
      }
    }
    // The 3-year comparison quoted in the FIN-002 steps
    const threeYear = await calculate("FIN-002", { cash_received: 10000, rate: 7.9, years: 3, fee: 0, fee_financed: false } as any, { now: new Date("2026-12-18T12:00:00Z") });
    assert.strictEqual(threeYear.outputs.monthly_payment, 312.9);
    assert.strictEqual(threeYear.outputs.total_borrowing_cost, 1264.49);
    assert.ok(PRIORITY_FALLBACK_CONTENT["FIN-002"].workedExample.steps.join(" ").includes("£312.90"));
    assert.ok(PRIORITY_FALLBACK_CONTENT["FIN-002"].workedExample.steps.join(" ").includes("£1,264.49"));
  });

  await t.test("2c. Fuel Cost (AUT-006) and Retirement Income (PEN-007) render authored Phase 2 guides, not the fallback", () => {
    for (const id of ["AUT-006", "PEN-007"]) {
      const guide = getCalculatorGuide(id);
      assert.ok(guide, `${id} must have an authored guide`);
      assert.ok(guide!.workedExample, `${id} guide must include a worked example`);
      assert.ok(guide!.officialSources.length > 0, `${id} guide must cite sources`);
      assert.strictEqual(PRIORITY_FALLBACK_CONTENT[id], undefined);
    }
    assert.strictEqual(getCalculatorGuide("FIN-002"), undefined);
    assert.strictEqual(getCalculatorGuide("AUT-003"), undefined);
  });

  await t.test("3. Category alias redirects and embed noindex canonical hygiene", () => {
    const calcPageFile = readFileSync(
      join(rootDir, "apps/web/src/app/calculators/[slug]/page.tsx"),
      "utf8"
    );
    assert.ok(calcPageFile.includes("permanentRedirect(calculatorPath(calc.slug))"));

    const catPageFile = readFileSync(
      join(rootDir, "apps/web/src/app/category/[category]/page.tsx"),
      "utf8"
    );
    assert.ok(catPageFile.includes("permanentRedirect(categoryPath(categoryLabel))"));

    const embedPageFile = readFileSync(
      join(rootDir, "apps/web/src/app/embed/[slug]/page.tsx"),
      "utf8"
    );
    assert.ok(embedPageFile.includes("index: false"));
    assert.strictEqual(embedPageFile.includes("alternates:"), false, "Noindex embed pages must not declare conflicting alternates.canonical");
  });

  await t.test("4. evaluateDataFreshness accurately classifies FRESH, AGING, STALE, and UNAVAILABLE", () => {
    const now = new Date("2026-12-18T12:00:00Z");

    const fresh = evaluateDataFreshness("2026-12-18T10:00:00Z", "GSC_API_URL_INSPECTION", 7, now);
    assert.strictEqual(fresh.freshnessStatus, "FRESH");
    assert.strictEqual(fresh.isStale, false);

    const aging = evaluateDataFreshness("2026-12-13T12:00:00Z", "GSC_API_SEARCH_ANALYTICS", 7, now);
    assert.strictEqual(aging.freshnessStatus, "AGING");
    assert.strictEqual(aging.isStale, false);

    const stale = evaluateDataFreshness("2026-10-10", "IMPORTED_COVERAGE_REPORT", 14, now);
    assert.strictEqual(stale.freshnessStatus, "STALE");
    assert.strictEqual(stale.isStale, true);

    const unavail = evaluateDataFreshness(null, "GSC_API_URL_INSPECTION", 7, now);
    assert.strictEqual(unavail.freshnessStatus, "UNAVAILABLE");
    assert.strictEqual(unavail.isStale, true);
  });

  await t.test("5. Imported coverage snapshot has datasetDate 2026-12-14, indexedStuckSince 2026-10-10, capturedDate 2026-12-18, and archived August separation", () => {
    const snapshotFile = readFileSync(
      join(rootDir, "apps/admin/src/lib/admin-data/gsc-indexing-snapshot.ts"),
      "utf8"
    );
    assert.ok(snapshotFile.includes('datasetDate: "2026-12-14"'));
    assert.ok(snapshotFile.includes('indexedStuckSince: "2026-10-10"'));
    assert.ok(snapshotFile.includes('capturedDate: "2026-12-18"'));
    assert.ok(snapshotFile.includes("knownUrls: 294"));
    assert.ok(snapshotFile.includes("indexedCount: 59"));

    const seoPageFile = readFileSync(
      join(rootDir, "apps/admin/src/app/seo/page.tsx"),
      "utf8"
    );
    assert.ok(seoPageFile.includes("API-Derived"));
    assert.ok(seoPageFile.includes("Imported Coverage Report (Non-API)"));
    assert.ok(seoPageFile.includes("Historical Baseline Snapshot (28 August 2026 — Archived)"));
    assert.ok(seoPageFile.includes("STALLED INDEXATION"));
  });

  await t.test("5b. Imported coverage report computes stalled indexation from 2026-10-10", () => {
    // gsc-indexing-snapshot.ts uses a Next-style extensionless import, so it is
    // checked textually; the stall logic it delegates to is exercised directly.
    const snapshotFile = readFileSync(join(rootDir, "apps/admin/src/lib/admin-data/gsc-indexing-snapshot.ts"), "utf8");
    assert.ok(snapshotFile.includes("computeIndexationStall("));
    assert.ok(snapshotFile.includes("LATEST_IMPORTED_GSC_COVERAGE_REPORT.indexedStuckSince"));

    const stall = computeIndexationStall("2026-10-10", new Date("2026-12-18T12:00:00Z"));
    assert.strictEqual(stall.stalledDays, 69);
    assert.strictEqual(stall.isIndexationStalled, true);
    assert.strictEqual(computeIndexationStall("2026-12-10", new Date("2026-12-18T12:00:00Z")).isIndexationStalled, false);
    assert.strictEqual(computeIndexationStall("not-a-date").stalledDays, 0);
  });

  await t.test("6. Sitemaps API does not expose deprecated contents[].indexed metrics", async () => {
    const gscFile = readFileSync(
      join(rootDir, "apps/admin/src/lib/admin-data/google-search-console.ts"),
      "utf8"
    );
    assert.strictEqual(gscFile.includes("indexedUrls"), false);
    assert.strictEqual(gscFile.includes("webContent?.indexed"), false);
    const seoPage = readFileSync(join(rootDir, "apps/admin/src/app/seo/page.tsx"), "utf8");
    assert.strictEqual(seoPage.includes("sm.indexedUrls"), false);

    const origFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({ sitemap: [{ path: "https://ukcalc.jomovate.com/sitemap.xml", errors: 0, warnings: 0, contents: [{ type: "web", submitted: "284", indexed: "59" }] }] }),
          { status: 200 }
        );
      const result = await fetchGoogleSearchSitemaps("tok", "https://ukcalc.jomovate.com/");
      assert.strictEqual(result.sitemaps.length, 1);
      assert.strictEqual(result.sitemaps[0].submittedUrls, 284);
      assert.strictEqual("indexedUrls" in result.sitemaps[0], false);
      assert.strictEqual(JSON.stringify(result.sitemaps[0]).includes("59"), false);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  await t.test("7. Mocked GSC API handles network failures, 401, 403, 429, 5xx, partial failures, and malformed JSON without reporting Connected or Fresh", async () => {
    // 7a. Network failure on OAuth token exchange
    await withTestGscEnv(async () => {
      globalThis.fetch = async () => {
        throw new Error("ECONNREFUSED");
      };
      const analytics = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(analytics.status, "UNAVAILABLE");
      assert.strictEqual(analytics.isConnected, false);
      assert.strictEqual(analytics.freshness?.freshnessStatus, "UNAVAILABLE");

      const monitoring = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(monitoring.status, "UNAVAILABLE");
      assert.strictEqual(monitoring.isConnected, false);
      assert.strictEqual(monitoring.freshness.freshnessStatus, "UNAVAILABLE");
    });

    // 7b. HTTP 401 Unauthorized on URL Inspection & Search Analytics
    await withTestGscEnv(async () => {
      globalThis.fetch = async (input: any) => {
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) {
          return new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });
        }
        return new Response(JSON.stringify({ error: { message: "Invalid credentials" } }), { status: 401 });
      };
      const analytics = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(analytics.status, "AUTH_ERROR");
      assert.strictEqual(analytics.isConnected, false);

      const monitoring = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(monitoring.status, "AUTH_ERROR");
      assert.strictEqual(monitoring.isConnected, false);
      assert.strictEqual(monitoring.freshness.freshnessStatus, "UNAVAILABLE");
    });

    // 7c. HTTP 403 Permission Denied
    await withTestGscEnv(async () => {
      globalThis.fetch = async (input: any) => {
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) {
          return new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });
        }
        return new Response(JSON.stringify({ error: { message: "Forbidden" } }), { status: 403 });
      };
      const monitoring = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(monitoring.status, "PERMISSION_DENIED");
      assert.strictEqual(monitoring.isConnected, false);
      assert.strictEqual(monitoring.freshness.freshnessStatus, "UNAVAILABLE");
    });

    // 7d. HTTP 429 Rate Limited
    await withTestGscEnv(async () => {
      globalThis.fetch = async (input: any) => {
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) {
          return new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });
        }
        return new Response(JSON.stringify({ error: { message: "Quota exceeded" } }), { status: 429 });
      };
      const analytics = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(analytics.status, "RATE_LIMITED");
      assert.strictEqual(analytics.isConnected, false);

      const monitoring = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(monitoring.status, "RATE_LIMITED");
      assert.strictEqual(monitoring.isConnected, false);
    });

    // 7e. HTTP 500 Server Error
    await withTestGscEnv(async () => {
      globalThis.fetch = async (input: any) => {
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) {
          return new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });
        }
        return new Response("Internal Server Error", { status: 500 });
      };
      const monitoring = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(monitoring.status, "UNAVAILABLE");
      assert.strictEqual(monitoring.isConnected, false);
      assert.strictEqual(monitoring.freshness.freshnessStatus, "UNAVAILABLE");
    });

    // 7f. Partial failure (queries succeed, pages fail; and 1 of 2 URLs fails) -> DEGRADED, never CONNECTED or FRESH
    await withTestGscEnv(async () => {
      let inspectCall = 0;
      globalThis.fetch = async (input: any, init?: any) => {
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) {
          return new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });
        }
        if (url.includes("searchAnalytics/query")) {
          const body = JSON.parse(String(init?.body || "{}"));
          if (!body.dimensions) {
            // Property-level totals request (ungrouped) succeeds
            return new Response(JSON.stringify({ rows: [{ clicks: 3, impressions: 900, ctr: 0.0033, position: 14.2 }] }), { status: 200 });
          }
          if (body.dimensions?.[0] === "query") {
            return new Response(JSON.stringify({ rows: [{ keys: ["uk tax"], clicks: 1, impressions: 100, ctr: 0.01, position: 12 }] }), { status: 200 });
          }
          return new Response(JSON.stringify({ error: { message: "Backend error" } }), { status: 503 });
        }
        if (url.includes("/sitemaps")) {
          return new Response(JSON.stringify({ sitemap: [{ path: "https://ukcalc.jomovate.com/sitemap.xml", warnings: 0, errors: 0, contents: [{ type: "web", submitted: 284 }] }] }), { status: 200 });
        }
        if (url.includes("urlInspection/index:inspect")) {
          inspectCall++;
          if (inspectCall === 1) {
            return new Response(JSON.stringify({ inspectionResult: { indexStatusResult: { verdict: "PASS", coverageState: "Submitted and indexed" } } }), { status: 200 });
          }
          return new Response(JSON.stringify({ error: { message: "Too many requests" } }), { status: 429 });
        }
        return new Response("Not Found", { status: 404 });
      };

      const analytics = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(analytics.status, "DEGRADED");
      assert.strictEqual(analytics.isConnected, false);
      assert.strictEqual(analytics.freshness?.isStale, true);
      // Verified property totals are kept; they are never replaced by summed query rows
      assert.strictEqual(analytics.totalImpressions, 900);
      assert.strictEqual(analytics.totalClicks, 3);

      const monitoring = await getAdminGscIndexMonitoring([
        { path: "/", label: "Home" },
        { path: "/calculators/personal-loan-calculator", label: "Personal Loan" },
      ]);
      assert.strictEqual(monitoring.status, "DEGRADED");
      assert.strictEqual(monitoring.isConnected, false);
      assert.strictEqual(monitoring.freshness.isStale, true);
      assert.strictEqual(monitoring.freshness.freshnessStatus, "STALE");
    });

    // 7g. Malformed JSON / missing indexStatusResult -> UNAVAILABLE, never CONNECTED
    await withTestGscEnv(async () => {
      globalThis.fetch = async (input: any) => {
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) {
          return new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });
        }
        if (url.includes("/sitemaps")) {
          return new Response(JSON.stringify({ sitemap: [] }), { status: 200 });
        }
        return new Response("{invalid-json", { status: 200 });
      };
      const monitoring = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(monitoring.status, "UNAVAILABLE");
      assert.strictEqual(monitoring.isConnected, false);
      assert.strictEqual(monitoring.errorCode, "MALFORMED_RESPONSE");
    });

    // 7h. Caching prevents repeated quota consumption on identical consecutive calls
    await withTestGscEnv(async () => {
      let fetchCalls = 0;
      globalThis.fetch = async (input: any) => {
        fetchCalls++;
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) {
          return new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });
        }
        if (url.includes("/sitemaps")) {
          return new Response(JSON.stringify({ sitemap: [] }), { status: 200 });
        }
        return new Response(JSON.stringify({ inspectionResult: { indexStatusResult: { verdict: "PASS", coverageState: "Submitted and indexed" } } }), { status: 200 });
      };

      const first = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      const callsAfterFirst = fetchCalls;
      const second = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(first.status, "CONNECTED");
      assert.strictEqual(second.status, "CONNECTED");
      assert.strictEqual(fetchCalls, callsAfterFirst, "Second call within TTL should use cache");
    });
  });

  await t.test("7i. Timeouts, Search Analytics 5xx and malformed advanced responses never report Connected or Fresh", async () => {
    // Timeout (AbortError) on every request
    await withTestGscEnv(async () => {
      globalThis.fetch = async () => {
        const err = new Error("The operation was aborted");
        err.name = "AbortError";
        throw err;
      };
      const analytics = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(analytics.status, "UNAVAILABLE");
      assert.strictEqual(analytics.isConnected, false);
      assert.match(analytics.errorMessage || "", /timed out/i);
      assert.notStrictEqual(analytics.freshness?.freshnessStatus, "FRESH");

      const monitoring = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(monitoring.isConnected, false);
      assert.notStrictEqual(monitoring.status, "CONNECTED");
      assert.notStrictEqual(monitoring.freshness.freshnessStatus, "FRESH");
    });

    // Timeout on URL Inspection only, after successful token + sitemaps
    await withTestGscEnv(async () => {
      globalThis.fetch = async (input: any) => {
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) return tokenOk();
        if (url.includes("/sitemaps")) return new Response(JSON.stringify({ sitemap: [] }), { status: 200 });
        const err = new Error("aborted");
        err.name = "AbortError";
        throw err;
      };
      const monitoring = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(monitoring.status, "UNAVAILABLE");
      assert.strictEqual(monitoring.isConnected, false);
      assert.strictEqual(monitoring.freshness.freshnessStatus, "UNAVAILABLE");
    });

    // HTTP 503 on Search Analytics
    await withTestGscEnv(async () => {
      globalThis.fetch = async (input: any) => {
        if (String(input).includes("oauth2.googleapis.com/token")) return tokenOk();
        return new Response("Service Unavailable", { status: 503 });
      };
      const analytics = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(analytics.status, "UNAVAILABLE");
      assert.strictEqual(analytics.isConnected, false);
      assert.strictEqual(analytics.totalClicks, null);
      assert.strictEqual(analytics.freshness?.freshnessStatus, "UNAVAILABLE");
    });

    // OAuth token endpoint 500 and malformed token JSON
    await withTestGscEnv(async () => {
      globalThis.fetch = async () => new Response("oops", { status: 500 });
      const a = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(a.status, "UNAVAILABLE");
      assert.strictEqual(a.isConnected, false);
    });
    await withTestGscEnv(async () => {
      globalThis.fetch = async () => new Response("{not json", { status: 200 });
      const a = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(a.status, "UNAVAILABLE");
      assert.strictEqual(a.isConnected, false);
    });

    // Search Analytics returns 200 with malformed JSON
    await withTestGscEnv(async () => {
      globalThis.fetch = async (input: any) => {
        if (String(input).includes("oauth2.googleapis.com/token")) return tokenOk();
        return new Response("<html>not json</html>", { status: 200 });
      };
      const analytics = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(analytics.status, "UNAVAILABLE");
      assert.strictEqual(analytics.errorCode, "MALFORMED_RESPONSE");
      assert.strictEqual(analytics.isConnected, false);
    });

    // Advanced query: malformed JSON and wrong shape map to 502, not a network error or empty success
    const origFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () => new Response("{broken", { status: 200 });
      const bad = await queryGoogleSearchAnalyticsAdvanced("tok", "https://ukcalc.jomovate.com/", { startDate: "2026-12-01", endDate: "2026-12-14" });
      assert.strictEqual(bad.statusCode, 502);
      assert.match(bad.error || "", /Malformed/);

      globalThis.fetch = async () => new Response(JSON.stringify({ rows: "nope" }), { status: 200 });
      const shape = await queryGoogleSearchAnalyticsAdvanced("tok", "https://ukcalc.jomovate.com/", { startDate: "2026-12-01", endDate: "2026-12-14" });
      assert.strictEqual(shape.statusCode, 502);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  await t.test("7j. Quota protection: 429 cooldown, failure caching and in-flight de-duplication", async () => {
    // A full 429 opens a cooldown: the next call sends no request at all
    await withTestGscEnv(async () => {
      let calls = 0;
      globalThis.fetch = async (input: any) => {
        calls++;
        if (String(input).includes("oauth2.googleapis.com/token")) return tokenOk();
        return new Response(JSON.stringify({ error: { message: "Quota exceeded" } }), { status: 429 });
      };
      const first = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(first.status, "RATE_LIMITED");
      const callsAfterFirst = calls;
      const second = await fetchLiveGoogleSearchOverview("7d"); // different cache key, same cooldown
      assert.strictEqual(second.status, "RATE_LIMITED");
      assert.strictEqual(second.isConnected, false);
      assert.match(second.errorMessage || "", /paused until/);
      assert.strictEqual(calls, callsAfterFirst, "no request may be sent during the 429 cooldown");

      const m1 = await getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]);
      assert.strictEqual(m1.status, "RATE_LIMITED");
      const callsAfterM1 = calls;
      const m2 = await getAdminGscIndexMonitoring([{ path: "/about", label: "About" }]);
      assert.strictEqual(m2.status, "RATE_LIMITED");
      assert.strictEqual(calls, callsAfterM1);
    });

    // Non-429 failures are cached briefly (no hammering on every page load)
    await withTestGscEnv(async () => {
      let calls = 0;
      globalThis.fetch = async () => {
        calls++;
        return new Response("down", { status: 503 });
      };
      const a = await fetchLiveGoogleSearchOverview("30d");
      const callsAfterA = calls;
      const b = await fetchLiveGoogleSearchOverview("30d");
      assert.strictEqual(a.status, "UNAVAILABLE");
      assert.strictEqual(b.status, "UNAVAILABLE");
      assert.strictEqual(calls, callsAfterA, "a failed result is served from the short failure cache");
    });

    // Concurrent identical requests share one upstream round trip
    await withTestGscEnv(async () => {
      let tokenCalls = 0;
      globalThis.fetch = async (input: any) => {
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) {
          tokenCalls++;
          await new Promise((r) => setTimeout(r, 20));
          return tokenOk();
        }
        if (url.includes("/sitemaps")) return new Response(JSON.stringify({ sitemap: [] }), { status: 200 });
        return new Response(JSON.stringify({ inspectionResult: { indexStatusResult: { verdict: "PASS", coverageState: "Submitted and indexed" } } }), { status: 200 });
      };
      const [x, y] = await Promise.all([
        getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]),
        getAdminGscIndexMonitoring([{ path: "/", label: "Home" }]),
      ]);
      assert.strictEqual(x.status, "CONNECTED");
      assert.strictEqual(y.status, "CONNECTED");
      assert.strictEqual(tokenCalls, 1);
    });

    // Inspection batch is capped at MAX_INSPECTION_URLS_PER_RUN
    await withTestGscEnv(async () => {
      let inspectCalls = 0;
      globalThis.fetch = async (input: any) => {
        const url = String(input);
        if (url.includes("oauth2.googleapis.com/token")) return tokenOk();
        if (url.includes("/sitemaps")) return new Response(JSON.stringify({ sitemap: [] }), { status: 200 });
        inspectCalls++;
        return new Response(JSON.stringify({ inspectionResult: { indexStatusResult: { verdict: "PASS" } } }), { status: 200 });
      };
      const many = Array.from({ length: 25 }, (_, i) => ({ path: `/p${i}`, label: `P${i}` }));
      const res = await getAdminGscIndexMonitoring(many);
      assert.strictEqual(res.inspections.length, 10);
      assert.strictEqual(inspectCalls, 10);
    });
  });

  await t.test("8. Priority URL inspection list includes all 4 priority calculators", () => {
    const paths = PRIORITY_INSPECTION_URLS.map((u) => u.path);
    assert.ok(paths.includes("/calculators/personal-loan-calculator"));
    assert.ok(paths.includes("/calculators/pcp-finance-calculator"));
    assert.ok(paths.includes("/calculators/fuel-cost-calculator"));
    assert.ok(paths.includes("/calculators/retirement-income-calculator"));
  });
});
