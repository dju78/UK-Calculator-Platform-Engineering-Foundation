# UKCalc Technical SEO Audit & Search Console Integration Report

**Domain:** `https://ukcalc.jomovate.com`  
**Audit Date:** 18 December 2026  
**Branch:** `feat/technical-seo-audit-gsc-api`  
**Baseline:** `origin/main` (`fc785d7`)

---

## 1. Executive Summary & Root-Cause Diagnosis

The latest Google Search Console (GSC) report for `https://ukcalc.jomovate.com` showed:
- **Known URLs:** 294 (284 in `sitemap.xml` + 10 `/embed/[slug]` routes)
- **Indexed:** 59 (unchanged since 10 October 2026)
- **Not Indexed:** 235
  - *Discovered – currently not indexed:* 226
  - *Crawled – currently not indexed:* 2
  - *Alternate page with proper canonical tag:* 7
- **Search Performance:** 99,548 impressions, 6 clicks (0.006% CTR)

### Primary Root Causes Identified
1. **Thin Content on 213 of 253 Calculators (`Discovered – currently not indexed: 226`, `Crawled – currently not indexed: 2`):**  
   Only 40 of 253 calculators had authored Phase 2 guides (`packages/calculator-content`). The remaining 213 calculators (including priority calculators **Personal Loan** `FIN-002` at ~125 words and **PCP Finance** `AUT-003` at ~173 words) rendered minimal SSR prose, leading Google's crawl-scheduling and quality classifiers to deprioritise indexing beyond ~59 pages (approx. 40 guided calculators + 19 category/core pages).
2. **Templated Metadata & Title Truncation (`99,548 impressions → 6 clicks`):**  
   Only 15 calculators had intent-targeted titles and descriptions in `PRIORITY_SEO_METADATA`; 238 fell back to generic boilerplate descriptions. In addition, **Fuel Cost Calculator** (`AUT-006`) had a 91-character `<title>` that truncated in Google SERPs, while **Personal Loan**, **PCP Finance**, and **Retirement Income** (`PEN-007`) were absent from `PRIORITY_SEO_METADATA`.
3. **Alternate Canonical Variants (`7 alternate canonicals`):**  
   - `getLiveCalculator()` resolved internal ID routes (e.g. `/calculators/fin-001`) with HTTP 200 and an alternate canonical tag instead of a `308` permanent redirect.
   - `/category/[category]` resolved kebab-case aliases with HTTP 200 and an alternate canonical tag instead of a `308` permanent redirect.
   - `/embed/[slug]` combined `robots: noindex, nofollow` with `rel="canonical"` pointing to `/calculators/[slug]`, sending conflicting signals alongside `robots.txt` `Disallow: /embed/`.

---

## 2. Technical SEO Audit Breakdown

| Area | Live Observation (`ukcalc.jomovate.com`) | Findings & Actions |
| --- | --- | --- |
| **`robots.txt`** | `Allow: /`, `Disallow: /embed/`, `Disallow: /api/`, `Sitemap: https://ukcalc.jomovate.com/sitemap.xml` | Healthy for public crawling. |
| **XML Sitemap** | `284` URLs (`1` home, `5` legal, `6` governance, `19` categories, `253` calculators); zero `/embed/` or `/admin/` routes | Clean URL set; all calculator URLs use canonical kebab-case slugs. |
| **HTTP Status Codes & Redirects** | `http://` -> `308` `https://`; trailing slash -> `308` non-trailing; unknown routes -> `404` | Added `permanentRedirect` (`308`) for non-canonical internal IDs (`/calculators/FIN-002` -> `/calculators/personal-loan-calculator`) and category aliases. |
| **Canonical Tags** | Self-referential canonicals on all 253 calculators, 19 categories, and static pages | Removed conflicting `alternates.canonical` from `noindex` `/embed/[slug]` pages. |
| **Server Performance** | Vercel CDN (`X-Vercel-Cache: HIT/PRERENDER`), TTFB 153–339 ms; homepage HTML 596 KB | Good edge TTFB; homepage renders all 253 links in SSR HTML for crawlability. |
| **JavaScript Rendering & Crawlable Links** | Homepage exposes 298 `<a href>` links in raw HTML; category & calculator pages include SSR headings, breadcrumbs, related links, and guides | Eliminated thin SSR HTML on unguided calculators via server-rendered `CalculatorFallbackGuide`. |
| **Orphan Pages** | All 253 calculators linked from `/` and their respective `/category/[category]` pages; cross-linked via `RelatedCalculators` | Zero orphan pages in the 284-URL sitemap. |
| **Metadata & Structured Data** | Unique titles/descriptions across all 253 calculators; `WebApplication`, `BreadcrumbList`, `WebSite`, `Organization` JSON-LD | Added/refined `PRIORITY_SEO_METADATA` for `FIN-002`, `AUT-003`, `AUT-006`, `PEN-007`; kept titles `<= 70` chars. |

---

## 3. Priority Calculator Remediation

1. **Personal Loan Calculator (`FIN-002` — `/calculators/personal-loan-calculator`):**
   - Added intent-matched title (`Personal Loan Calculator UK | Repayments & APR | UK Calculator Platform`, 66 chars) and description (152 chars).
   - Added rich UK editorial methodology, FCA Representative APR / Consumer Credit Act considerations, dynamic input explanations, and 3 interactive FAQs in `CalculatorFallbackGuide`.
2. **PCP Finance Calculator (`AUT-003` — `/calculators/pcp-finance-calculator`):**
   - Added intent-matched title (`PCP Finance Calculator UK | Monthly & Balloon | UK Calculator Platform`, 68 chars) and description (142 chars).
   - Added UK PCP methodology explaining deposit, depreciation, interest on deferred balloon (GFV), excess mileage charges, and 3 interactive FAQs.
3. **Fuel Cost Calculator (`AUT-006` — `/calculators/fuel-cost-calculator`):**
   - Shortened title from 91 chars to 67 chars (`UK Fuel Cost Calculator | Petrol & Diesel Trip | UK Calculator Platform`) to prevent SERP truncation. Preserved existing 970-word Phase 2 guide.
4. **Retirement Income Calculator (`PEN-007` — `/calculators/retirement-income-calculator`):**
   - Added intent-matched title (`Retirement Income Calculator UK | 2026/27 Tax | UK Calculator Platform`, 68 chars) and 139-char description replacing the 186-char boilerplate fallback. Preserved existing 1,313-word Phase 2 guide.

---

## 4. Authorised Google Search Console API Integration (`apps/admin`)

Extended `apps/admin/src/lib/admin-data/google-search-console.ts`, `gsc-indexing-snapshot.ts`, `/api/search-console`, and `/seo`:
- **Search Analytics API** (`searchanalytics/query`): live clicks, impressions, CTR, position, top queries, and top pages with 2–3 day latency awareness.
- **URL Inspection API** (`urlInspection/index:inspect`): automated per-URL index monitoring for `PRIORITY_INSPECTION_URLS` (Homepage, Personal Loan, PCP Finance, Fuel Cost, Retirement Income, Income Tax, Mortgage, Stamp Duty).
- **Sitemaps API** (`sites/{siteUrl}/sitemaps`): live sitemap submission/download/error/indexed count monitoring.
- **Provenance & Freshness Controls:**
  - Strict separation between **`API-Derived`** metrics and **`Imported Coverage Report (Non-API)`**.
  - `evaluateDataFreshness()` classifies sources as `FRESH`, `AGING`, `STALE`, or `UNAVAILABLE` and flags the imported coverage report (stuck at 59 indexed since `2026-10-10`) with a visible **`STALE DATA`** badge.
  - Fails closed (`NOT_CONFIGURED`, `AUTH_ERROR`, `PERMISSION_DENIED`) when credentials are absent or unauthorised—never fabricates indexing results.

---

## 5. Post-Deployment Verification Checklist (Do Not Execute Until PR Approved & Deployed)
1. Provision `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_SERVICE_ACCOUNT_KEY` (with `webmasters.readonly` access on `https://ukcalc.jomovate.com/`) in the admin runtime environment.
2. Verify in `/seo` that `API-Derived` Search Analytics, URL Inspection, and Sitemaps panels transition from `Not configured` to `Connected`.
3. In Google Search Console, run live URL Inspection on `/calculators/personal-loan-calculator`, `/calculators/pcp-finance-calculator`, `/calculators/fuel-cost-calculator`, and `/calculators/retirement-income-calculator` after deployment.
