# UKCalc Technical SEO Audit & Search Console Integration Report

**Domain:** `https://ukcalc.jomovate.com`  
**Audit Date:** 18 December 2026 (corrective revision 18 December 2026)  
**Branch:** `feat/technical-seo-audit-gsc-api`  
**Baseline:** `origin/main` (`fc785d7`)

---

## 1. Executive Summary & Root-Cause Diagnosis

The latest imported Google Search Console (GSC) coverage report for `https://ukcalc.jomovate.com` (dataset date **14 December 2026**, captured **18 December 2026**) showed:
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
| **HTTP Status Codes & Redirects** | `http://` -> `308` `https://`; trailing slash -> `308` non-trailing; unknown routes -> `404` | Internal-ID calculator URLs (`/calculators/FIN-002`, `/calculators/fin-002`) and kebab-case category aliases (`/category/finance-and-debt`) now `308` to the canonical URL via `next.config.ts` `redirects()` generated from the published registry (522 rules), sending exactly one `Location` header. The page-level `permanentRedirect` remains as a fallback (see §6.4). |
| **Canonical Tags** | Self-referential canonicals on all 253 calculators, 19 categories, and static pages | Removed conflicting `alternates.canonical` from `noindex` `/embed/[slug]` pages. |
| **Server Performance** | Vercel CDN (`X-Vercel-Cache: HIT/PRERENDER`), TTFB 153–339 ms; homepage HTML 596 KB | Good edge TTFB; homepage renders all 253 links in SSR HTML for crawlability. |
| **JavaScript Rendering & Crawlable Links** | Homepage exposes 298 `<a href>` links in raw HTML; category & calculator pages include SSR headings, breadcrumbs, related links, and guides | Eliminated thin SSR HTML on unguided calculators via server-rendered `CalculatorFallbackGuide`. |
| **Orphan Pages** | All 253 calculators linked from `/` and their respective `/category/[category]` pages; cross-linked via `RelatedCalculators` | Zero orphan pages in the 284-URL sitemap. |
| **Metadata & Structured Data** | Unique titles/descriptions across all 253 calculators; `WebApplication`, `BreadcrumbList`, `WebSite`, `Organization` JSON-LD | Added/refined `PRIORITY_SEO_METADATA` for `FIN-002`, `AUT-003`, `AUT-006`, `PEN-007`; kept titles `<= 70` chars. |

---

## 3. Priority Calculator Remediation

1. **Personal Loan Calculator (`FIN-002` — `/calculators/personal-loan-calculator`):**
   - Added intent-matched title (`Personal Loan Calculator UK | Repayments & APR | UK Calculator Platform`, 66 chars) and description (152 chars).
   - Fallback guide content moved to `apps/web/src/lib/calculator-fallback-content.ts`: annuity methodology matching the engine (nominal annual rate ÷ 12), an engine-verified worked example (£10,000 at 7.9%: £202.29/month over 5 years vs £312.90 over 3 years), legislation-verified early settlement rights, 3 FAQs and cited legislation.gov.uk sources (see §6.3).
2. **PCP Finance Calculator (`AUT-003` — `/calculators/pcp-finance-calculator`):**
   - Added intent-matched title (`PCP Finance Calculator UK | Monthly & Balloon | UK Calculator Platform`, 68 chars) and description (142 chars).
   - PCP methodology matching the engine (effective-rate APR, interest on the deferred GFV), an engine-verified worked example (£25,000 car, £380.33/month, £3,144.97 interest on the balloon), corrected voluntary-termination wording (ss.99–100), 3 FAQs and cited sources.
3. **Fuel Cost Calculator (`AUT-006` — `/calculators/fuel-cost-calculator`):**
   - Shortened title from 91 chars to 67 chars (`UK Fuel Cost Calculator | Petrol & Diesel Trip | UK Calculator Platform`) to prevent SERP truncation. Preserved existing 970-word Phase 2 guide (authored guide with engine-verified worked example and GOV.UK / legislation sources; the fallback guide does not render for this calculator).
4. **Retirement Income Calculator (`PEN-007` — `/calculators/retirement-income-calculator`):**
   - Added intent-matched title (`Retirement Income Calculator UK | 2026/27 Tax | UK Calculator Platform`, 68 chars) and 139-char description replacing the 186-char boilerplate fallback. Preserved existing 1,313-word Phase 2 guide (lump sum allowance £268,275, State Pension £241.30/week 2026/27, Personal Allowance £12,570; the fallback guide does not render for this calculator).

---

## 4. Authorised Google Search Console API Integration (`apps/admin`)

Extended `apps/admin/src/lib/admin-data/google-search-console.ts`, `gsc-indexing-snapshot.ts`, `/api/search-console`, and `/seo`:
- **Search Analytics API** (`searchAnalytics/query`): property-level clicks, impressions, CTR and average position from a separate ungrouped request, plus top queries and top pages, for finalised web search data (2–3 day latency). See section 7.
- **URL Inspection API** (`urlInspection/index:inspect`): per-URL index status for `PRIORITY_INSPECTION_URLS` (Homepage, Personal Loan, PCP Finance, Fuel Cost, Retirement Income, Income Tax, Mortgage, Stamp Duty), capped at 10 URLs per run.
- **Sitemaps API** (`sites/{siteUrl}/sitemaps`): submission, last download, submitted URL count, errors and warnings. **The deprecated `contents[].indexed` field is not read or displayed**; index status comes from URL Inspection only.
- Scope: `https://www.googleapis.com/auth/webmasters.readonly` only (read-only service-account JWT).

### 4.1 Three clearly separated data sources

| Source | Where shown in `/seo` | Dates | Badge / label |
| --- | --- | --- | --- |
| **Live API data** (Search Analytics, URL Inspection, Sitemaps) | "API-Derived" panels | Fetched on demand; freshness computed from the API date range or fetch time | Status badge (`Connected`, `Warning`, `Rate Limited`, `Auth Error`, …) and `FRESH` / `AGING` / `STALE` / `UNAVAILABLE` freshness |
| **December imported coverage report** (owner-exported, non-API) | "Current Imported Coverage Report" | `datasetDate` **2026-12-14**, `indexedStuckSince` **2026-10-10**, `capturedDate` **2026-12-18** | `Imported Coverage Report (Non-API)`, dataset freshness, `STALLED INDEXATION (Nd since 2026-10-10)` |
| **August historical snapshot** | "Historical Baseline Snapshot (28 August 2026 — Archived)" | `datasetDate` 2026-08-28 | `Archived Baseline (Superseded by 2026-12-14)`; comparison only |

### 4.2 Synchronisation model, caching and quota protection

- **Not scheduled.** There is no cron job or background sync. GSC is queried **on demand** when an authenticated admin loads `/seo` or calls `/api/search-console` (URL Inspection only with `?inspect=1`).
- **Per-process in-memory cache:** successful Search Analytics results 15 min; successful URL Inspection/Sitemaps results 60 min; failed or partial results 2 min (so a failing API is not hit on every page load).
- **429 cooldown:** after an HTTP 429 (full or partial), no further request is sent to that API family for 5 minutes; callers receive `RATE_LIMITED` with the resume time.
- **In-flight de-duplication:** concurrent identical requests share one upstream round trip.
- **Limitation:** the cache is per serverless instance, so a cold start can issue a fresh request. Google's URL Inspection quota (per property, per day) is not tracked across instances.

### 4.3 Status handling (never reports failures as Connected or Fresh)

| Condition | Status | `isConnected` | Freshness |
| --- | --- | --- | --- |
| Credentials absent | `NOT_CONFIGURED` | false | `UNAVAILABLE` |
| OAuth 400/401, API 401 | `AUTH_ERROR` | false | `UNAVAILABLE` |
| API 403 | `PERMISSION_DENIED` | false | `UNAVAILABLE` |
| API 429 (all requests) / during cooldown | `RATE_LIMITED` | false | `UNAVAILABLE` |
| 5xx, network failure, timeout (AbortError) | `UNAVAILABLE` (`NETWORK_ERROR`) | false | `UNAVAILABLE` |
| Malformed JSON or missing required fields (incl. advanced queries) | `UNAVAILABLE` (`MALFORMED_RESPONSE`) | false | `UNAVAILABLE` |
| Partial failure (some requests succeed) | `DEGRADED` ("Warning") | false | `STALE` / `UNAVAILABLE`, labelled "Partial failure" |
| All requests succeed | `CONNECTED` | true | computed from data date / fetch time |

All rows are covered by behavioural tests with a mocked `fetch` in `tests/seo-audit-gsc-api.test.ts` (tests 7, 7i, 7j).

### 4.4 Credential verification

No Google service-account credentials were available in the local development environment (no `.env` files and no `GOOGLE_SERVICE_ACCOUNT_*` variables), so **live read-only authentication against Search Console was not verified** in this revision. No live API figures are stated anywhere in this report or the codebase; the `/seo` panels show `Not configured` until credentials are provisioned.

## 5. Post-Deployment Verification Checklist (Do Not Execute Until PR Approved & Deployed)
1. Provision `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_SERVICE_ACCOUNT_KEY` (with `webmasters.readonly` access on `https://ukcalc.jomovate.com/`) in the admin runtime environment.
2. Verify in `/seo` that `API-Derived` Search Analytics, URL Inspection, and Sitemaps panels transition from `Not configured` to `Connected` (a `403` means the service account has not been added as a user on the property).
3. In Google Search Console, run live URL Inspection on `/calculators/personal-loan-calculator`, `/calculators/pcp-finance-calculator`, `/calculators/fuel-cost-calculator`, and `/calculators/retirement-income-calculator` after deployment.

---

## 6. Corrective Revision (18 December 2026)

### 6.1 Coverage report dates
`LATEST_IMPORTED_GSC_COVERAGE_REPORT` now uses `datasetDate: "2026-12-14"`, `indexedStuckSince: "2026-10-10"`, `capturedDate: "2026-12-18"`. Stalled-indexation days are computed by `computeIndexationStall()` (69 days at 18 December 2026; flagged when > 14 days).

### 6.2 Fallback guide review
- Fuel Cost (`AUT-006`) and Retirement Income (`PEN-007`) render their authored Phase 2 guides (methodology, engine-verified worked example, official sources); the fallback guide is not used for them and was not changed.
- Personal Loan (`FIN-002`) and PCP Finance (`AUT-003`) fallback content was rewritten with engine-accurate methodology, engine-verified worked examples (asserted in test 2b, so any drift from the engine fails CI) and cited sources.
- The generic fallback (calculators without an authored guide) no longer repeats the filler sentence "Enter a value for … to include it in the calculation" for every input, and no longer states that non-rules-sensitive calculators transmit nothing externally (replaced by the verified statement that figures are processed in the browser). **It remains a template**; unique methodology for the ~210 unguided calculators requires authored Phase 2 guides.

### 6.3 Financial editorial claims verified against primary sources (legislation.gov.uk, read 18 December 2026)

| Claim (previous wording) | Finding | Action |
| --- | --- | --- |
| "Under CONC 3.5.7R at least 51% of customers must receive the Representative APR" | Could not be verified: FCA Handbook pages returned no readable rule text | **Removed.** Replaced with a non-specific statement that the representative APR is not guaranteed |
| Early settlement: "28 days plus 1 month (~58 days' interest)" | Inaccurate: 28-day settlement date is reg 5; reg 6 allows deferral by one month **or 30 days** where more than a year remains; "58 days" does not appear | **Corrected** to cite regs 5 and 6 precisely |
| s.95A compensation: >£8,000 in 12 months, 1% / 0.5%, fixed rate | Accurate; cap is a % of the amount repaid early, must be fair and objectively justified; excludes land-secured agreements and overdrafts | **Kept, made precise** |
| s.94 right to settle early at any time | Accurate | Kept |
| PCP VT "available once you have paid 50% of the 'Total Amount Payable'" | Inaccurate: s.99 allows termination at any time before the final payment falls due; s.100 makes the debtor liable to top up to half the **'total price'**; s.100(4) covers failure to take reasonable care | **Corrected**; noted that ss.99–100 apply only where the PCP is a regulated HP/conditional sale agreement |
| "Lenders may also pursue excess mileage charges" on VT | Unverifiable (not settled by the Act; MoneyHelper/FOS not retrievable) | **Removed** |

### 6.4 Duplicate `Location` header on redirects
Playwright found that render-time `permanentRedirect()` in Next 16.3.2 sent the `Location` header **twice** (consistently for `/category/finance-and-debt`, intermittently for `/calculators/FIN-002`). Redirects for internal IDs and category aliases are now generated in `next.config.ts` and resolved by the router (one header). The e2e test asserts exactly one `Location` header.

### 6.5 Verification executed for this revision
| Check | Result |
| --- | --- |
| `tsc` root build (`npm run build`) | Pass |
| `tsc --noEmit` web and admin | Pass |
| `npm test` | 1,196 pass / 0 fail |
| `tests/seo-audit-gsc-api.test.ts` | 14 / 14 pass |
| ESLint web / admin | Pass (1 existing warning in `outputLabels.ts`, untouched) |
| `next build` web and admin | Pass |
| Playwright `seo-routing`, `smoke`, `platform-a11y`, `legal`, `governance` (production build, Chromium) | 141 pass / 0 fail |

New Playwright checks cover the four priority calculators: HTTP 200, no `noindex`, self-referencing canonical, presence in `sitemap.xml`, server-rendered guide and worked example, a single `<h1>`, and zero serious/critical axe (WCAG 2 A/AA) violations.

### 6.6 Outstanding limitations
- Live GSC authentication is not verified (no credentials available locally).
- The generic fallback guide is still templated for calculators without authored guides.
- The in-memory cache and quota protection are per instance, not shared across serverless instances.
- The underlying Next.js duplicate-`Location` behaviour for render-time redirects is avoided for known aliases, but other non-canonical variants (e.g. mixed-case slugs) still use the page-level fallback.

---

## 7. Search Analytics Aggregation Correction (19 December 2026)

### 7.1 Defect
`queryGoogleSearchAnalytics` requested only the top 10 rows (`rowLimit: 10`) grouped by `query`, and `mapGoogleSearchAnalyticsResponse` summed those rows into the property-wide KPIs. Top-N rows exclude every query beyond the limit and all anonymised queries, so the dashboard under-reported badly: it showed **340 impressions** for 19 November to 16 December 2026, while the Search Console Performance report recorded **19,586 impressions for 1 to 16 December alone**. No request set `type`, so the search type relied on the API default.

### 7.2 Correction
- **Property totals:** a separate ungrouped request (no `dimensions`, `aggregationType: "byProperty"`) returns one row whose clicks, impressions, CTR and position are used for the KPI cards exactly as Google returns them (`queryGoogleSearchAnalyticsTotals`).
- **Matching scope:** the totals, top queries and top pages requests share the same property, `startDate`/`endDate`, `type: "web"` and `dataState: "final"`. The window and search type are displayed in `/seo` and returned in `reportingQuery` by `/api/search-console`.
- **Top queries and top pages** remain separate top-10 lists and are never summed into KPIs. A note in `/seo` explains that their rows will not add up to the totals.
- **No substitution on failure:** if the totals request fails (HTTP error, timeout or malformed/unexpected shape), KPIs are `null` with the matching error status, and no grouped request is sent. If totals succeed but a top-N request fails, the verified totals are kept and the status is `DEGRADED`.
- **Zero data** is reported only when the aggregate request itself returns no rows.

### 7.3 Mobile layout
- `MetricCard` cards can shrink inside the two-column mobile grid (`min-w-0`); long values such as the canonical host use the `longValue` variant (smaller monospace face that wraps); labels, badges and footers wrap instead of overflowing.
- The reporting window row wraps between segments while keeping `start to end` on one line; the period switcher wraps on narrow screens and does not shrink on wider ones.

### 7.4 Verification
- `tests/admin-gsc-property-totals.test.ts` (mocked `fetch`): aggregate versus top-10 sum (19,586 versus 340), request scope parity for 24h/7d/30d, totals failure for 400/401/403/429/5xx/timeout/malformed shapes, zero data, partial top-N failure, reconciliation of KPIs with the aggregate for identical windows, and mobile layout markup.
- `tests/seo-audit-gsc-api.test.ts` 7f updated so its mock answers the totals request; it also asserts that verified totals are retained when landing pages fail.
- **Live reconciliation** requires the production service account. After deployment, run for the same window as the Search Console Performance report (Search type: Web):
  `npm run gsc:reconcile -- --start 2026-12-01 --end 2026-12-16 --expect-impressions 19586`
  The command exits non-zero on any mismatch. Live figures were not available in the development environment.

