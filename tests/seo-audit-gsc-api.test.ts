import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  PRIORITY_SEO_METADATA,
  getCalculatorSEOMetadata,
} from "../apps/web/src/lib/calculator-seo-metadata.js";
import {
  evaluateDataFreshness,
  getAdminGscIndexMonitoring,
  PRIORITY_INSPECTION_URLS,
} from "../apps/admin/src/lib/admin-data/google-search-console.js";
import { calculatorRegistry } from "../packages/calculator-registry/src/index.js";

const rootDir = process.cwd();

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

  await t.test("2. CalculatorFallbackGuide provides rich UK content for FIN-002 and AUT-003 and dynamic input explanations", () => {
    const fallbackFile = readFileSync(
      join(rootDir, "apps/web/src/components/calculators/CalculatorFallbackGuide.tsx"),
      "utf8"
    );
    assert.ok(fallbackFile.includes('"FIN-002"'));
    assert.ok(fallbackFile.includes('"AUT-003"'));
    assert.ok(fallbackFile.includes("Representative APR"));
    assert.ok(fallbackFile.includes("Guaranteed Future Value"));
    assert.ok(fallbackFile.includes("Inputs explained"));

    const calcPageFile = readFileSync(
      join(rootDir, "apps/web/src/app/calculators/[slug]/page.tsx"),
      "utf8"
    );
    assert.ok(calcPageFile.includes("CalculatorFallbackGuide"));
    assert.ok(calcPageFile.includes("permanentRedirect(calculatorPath(calc.slug))"));
  });

  await t.test("3. Category alias redirects and embed noindex canonical hygiene", () => {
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
    assert.strictEqual(fresh.ageDays, 0);

    const aging = evaluateDataFreshness("2026-12-13T12:00:00Z", "GSC_API_SEARCH_ANALYTICS", 7, now);
    assert.strictEqual(aging.freshnessStatus, "AGING");
    assert.strictEqual(aging.isStale, false);
    assert.strictEqual(aging.ageDays, 5);

    const stale = evaluateDataFreshness("2026-10-10", "IMPORTED_COVERAGE_REPORT", 14, now);
    assert.strictEqual(stale.freshnessStatus, "STALE");
    assert.strictEqual(stale.isStale, true);
    assert.strictEqual(stale.ageDays, 69);

    const unavail = evaluateDataFreshness(null, "GSC_API_URL_INSPECTION", 7, now);
    assert.strictEqual(unavail.freshnessStatus, "UNAVAILABLE");
    assert.strictEqual(unavail.isStale, true);
  });

  await t.test("5. URL Inspection monitoring fails closed with NOT_CONFIGURED and never fabricates results", async () => {
    const origEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const origKey = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
    delete process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    delete process.env.GOOGLE_SERVICE_ACCOUNT_KEY;

    try {
      const monitoring = await getAdminGscIndexMonitoring();
      assert.strictEqual(monitoring.status, "NOT_CONFIGURED");
      assert.strictEqual(monitoring.isConnected, false);
      assert.strictEqual(monitoring.inspections.length, 0);
      assert.strictEqual(monitoring.sitemaps.length, 0);
      assert.strictEqual(monitoring.freshness.freshnessStatus, "UNAVAILABLE");
    } finally {
      if (origEmail !== undefined) process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = origEmail;
      if (origKey !== undefined) process.env.GOOGLE_SERVICE_ACCOUNT_KEY = origKey;
    }
  });

  await t.test("6. Priority URL inspection list includes all 4 priority calculators", () => {
    const paths = PRIORITY_INSPECTION_URLS.map((u) => u.path);
    assert.ok(paths.includes("/calculators/personal-loan-calculator"));
    assert.ok(paths.includes("/calculators/pcp-finance-calculator"));
    assert.ok(paths.includes("/calculators/fuel-cost-calculator"));
    assert.ok(paths.includes("/calculators/retirement-income-calculator"));
  });

  await t.test("7. Admin SEO console separates API-Derived metrics from Imported Coverage Report and flags stale data", () => {
    const seoPageFile = readFileSync(
      join(rootDir, "apps/admin/src/app/seo/page.tsx"),
      "utf8"
    );
    assert.ok(seoPageFile.includes("API-Derived"));
    assert.ok(seoPageFile.includes("Imported Coverage Report (Non-API)"));
    assert.ok(seoPageFile.includes("STALE DATA"));
    assert.ok(seoPageFile.includes("URL-Level Index Monitoring"));

    const snapshotFile = readFileSync(
      join(rootDir, "apps/admin/src/lib/admin-data/gsc-indexing-snapshot.ts"),
      "utf8"
    );
    assert.ok(snapshotFile.includes("knownUrls: 294"));
    assert.ok(snapshotFile.includes("indexedCount: 59"));
    assert.ok(snapshotFile.includes("notIndexedCount: 235"));
    assert.ok(snapshotFile.includes("discoveredNotIndexedCount: 226"));
    assert.ok(snapshotFile.includes("crawledNotIndexedCount: 2"));
    assert.ok(snapshotFile.includes("alternateCanonicalCount: 7"));
    assert.ok(snapshotFile.includes("impressions: 99548"));
    assert.ok(snapshotFile.includes("clicks: 6"));
  });
});
