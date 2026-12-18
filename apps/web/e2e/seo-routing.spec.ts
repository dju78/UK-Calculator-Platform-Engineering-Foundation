import { test, expect } from '@playwright/test';
import { liveCalculators } from '../src/lib/calculators';

/**
 * Routing and SEO regressions.
 *
 * The sitemap previously advertised /calculators/<INTERNAL-ID> for all 55
 * calculators - none of which is the URL the site actually links to - and both
 * the sitemap and robots.txt pointed at a domain that does not serve the app.
 */

const calculators = liveCalculators as Array<{ id: string; slug: string; name: string; category: string }>;
const categories = [...new Set(calculators.map(c => c.category))];

/**
 * Every non-homepage standalone route the sitemap must advertise: the legal
 * set, plus the Phase 4 governance pages. Listed explicitly rather than as a
 * bare count, so adding a page means naming it here and the assertion below
 * keeps meaning something.
 */
const standalonePages = [
  '/privacy',
  '/terms',
  '/disclaimer',
  '/accessibility',
  '/commercial-disclosure',
  '/about',
  '/for-organisations',
  '/contact',
  '/editorial-policy',
  '/how-we-check-our-figures',
  '/updates',
];

test.describe('Sitemap', () => {
  test('lists every calculator by slug, never by internal id', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();

    for (const calc of calculators) {
      expect(xml, `${calc.id} should appear as a slug URL`).toContain(`/calculators/${calc.slug}`);
    }
    // No internal-id URLs at all.
    expect(xml).not.toMatch(/\/calculators\/[A-Z]{3}-\d{3}/);
  });

  test('encodes category URLs and covers every category and legal page', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    for (const category of categories) {
      expect(xml).toContain(`/category/${encodeURIComponent(category.toLowerCase())}`);
    }
    for (const page of standalonePages) {
      expect(xml).toContain(page);
    }
    // Raw spaces and ampersands would make the sitemap invalid.
    const locs = xml.match(/<loc>([^<]*)<\/loc>/g) ?? [];
    // Homepage plus every standalone page, category and calculator, and
    // nothing else - so an accidentally duplicated or orphaned entry fails.
    expect(locs.length).toBe(1 + standalonePages.length + categories.length + calculators.length);
    for (const loc of locs) {
      expect(loc).not.toMatch(/<loc>[^<]* [^<]*<\/loc>/);
      expect(loc.replace(/<\/?loc>/g, '')).not.toContain('&');
    }
  });
});

test.describe('robots.txt', () => {
  test('permits crawling and points at the sitemap on the same origin', async ({ request }) => {
    const body = await (await request.get('/robots.txt')).text();
    expect(body).toContain('Allow: /');
    expect(body).not.toMatch(/Disallow:\s*\/\s*$/m);
    expect(body).toContain('/sitemap.xml');
  });
});

test.describe('Per-page metadata', () => {
  test('every calculator page has a unique title, description and canonical', async ({ request }) => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();

    for (const calc of calculators) {
      const html = await (await request.get(`/calculators/${calc.slug}`)).text();
      const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
      const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
      const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];

      expect(title, `${calc.id} title`).toBeTruthy();
      expect(description, `${calc.id} description`).toBeTruthy();
      expect(canonical, `${calc.id} canonical`).toContain(`/calculators/${calc.slug}`);

      expect(titles.has(title!), `${calc.id} duplicate title`).toBe(false);
      expect(descriptions.has(description!), `${calc.id} duplicate description`).toBe(false);
      titles.add(title!);
      descriptions.add(description!);
    }
  });

  test('rules-sensitive pages reference the 2026/27 tax year, not an older one', async ({ request }) => {
    const html = await (await request.get('/calculators/take-home-pay-calculator')).text();
    expect(html).toContain('2026/27');
    expect(html).not.toContain('2025/26');
  });

  test('calculator pages carry valid, factual structured data', async ({ request }) => {
    const html = await (await request.get('/calculators/loan-calculator')).text();
    const matches = Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g));
    expect(matches.length).toBeGreaterThan(0);
    const blocks = matches.map((m) => JSON.parse(m[1]));
    
    // 1. WebApplication entity with stable @id and graph linkage
    const data = blocks.find((b) => b['@type'] === 'WebApplication');
    expect(data).toBeTruthy();
    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('WebApplication');
    expect(data['@id']).toContain('/calculators/loan-calculator#webapplication');
    expect(data.url).toContain('/calculators/loan-calculator');
    expect(data.isPartOf?.['@id']).toContain('/#website');
    expect(data.provider?.['@id']).toContain('/#organization');
    expect(data.brand?.['@id']).toContain('/#organization');
    // No invented ratings, prices or reviews.
    expect(data.aggregateRating).toBeUndefined();
    expect(data.review).toBeUndefined();

    // 2. No duplicate anonymous Organization objects
    const anonymousOrg = blocks.find((b) => b['@type'] === 'Organization');
    expect(anonymousOrg).toBeUndefined();

    // 3. FAQPage is absent from JSON-LD across calculator routes
    const faqBlock = blocks.find((b) => b['@type'] === 'FAQPage');
    expect(faqBlock).toBeUndefined();

    // 4. Visible FAQ content remains present in HTML where supplied (e.g. UK Income Tax Calculator)
    const taxHtml = await (await request.get('/calculators/uk-income-tax-calculator')).text();
    expect(taxHtml).toContain('Common questions');
    const taxMatches = Array.from(taxHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g));
    const taxBlocks = taxMatches.map((m) => JSON.parse(m[1]));
    expect(taxBlocks.find((b) => b['@type'] === 'FAQPage')).toBeUndefined();
  });
});

test.describe('Deep links', () => {
  test('every calculator route loads directly', async ({ request }) => {
    for (const calc of calculators) {
      const res = await request.get(`/calculators/${calc.slug}`);
      expect(res.status(), `${calc.id} (${calc.slug})`).toBe(200);
    }
  });

  test('every category route loads directly', async ({ request }) => {
    for (const category of categories) {
      const res = await request.get(`/category/${encodeURIComponent(category.toLowerCase())}`);
      expect(res.status(), category).toBe(200);
    }
  });

  test('unknown calculators and categories return 404, not an empty page', async ({ request }) => {
    expect((await request.get('/calculators/not-a-real-calculator')).status()).toBe(404);
    expect((await request.get('/category/not-a-real-category')).status()).toBe(404);
  });

  test('internal-id calculator routes and kebab category aliases 308 redirect to canonical URLs', async ({ request }) => {
    const locations = (res: { headersArray(): Array<{ name: string; value: string }> }) =>
      res.headersArray().filter((h) => h.name.toLowerCase() === 'location').map((h) => h.value);

    for (const path of ['/calculators/FIN-002', '/calculators/fin-002']) {
      const calcRedirect = await request.get(path, { maxRedirects: 0 });
      expect(calcRedirect.status(), path).toBe(308);
      expect(locations(calcRedirect), `${path} must send exactly one Location header`).toEqual(['/calculators/personal-loan-calculator']);
    }

    const catRedirect = await request.get('/category/finance-and-debt', { maxRedirects: 0 });
    expect(catRedirect.status()).toBe(308);
    expect(locations(catRedirect), 'category alias must send exactly one Location header').toEqual(['/category/finance%20%26%20debt']);

    const followed = await request.get('/calculators/FIN-002');
    expect(followed.status()).toBe(200);
    expect(new URL(followed.url()).pathname).toBe('/calculators/personal-loan-calculator');

    const embedHtml = await (await request.get('/embed/loan-calculator')).text();
    expect(embedHtml).toContain('noindex');
    expect(embedHtml).not.toMatch(/<link[^>]+rel="canonical"/i);
  });

  test('security headers are present on a deep link', async ({ request }) => {
    const res = await request.get('/calculators/loan-calculator');
    const headers = res.headers();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['referrer-policy']).toBeTruthy();
  });
});

test.describe('Disclaimers', () => {
  test('the health calculator does not carry a finance-only disclaimer', async ({ page }) => {
    await page.goto('/calculators/bmi-calculator');
    const disclaimer = page.getByRole('note');
    await expect(disclaimer).toContainText(/not medical advice/i);
    await expect(disclaimer).not.toContainText(/tax/i);
  });

  test('tax pages disclaim advice and name the tax year', async ({ page }) => {
    await page.goto('/calculators/take-home-pay-calculator');
    const disclaimer = page.getByRole('note');
    await expect(disclaimer).toContainText(/not tax advice/i);
    await expect(disclaimer).toContainText('2026/27');
  });
});

test.describe('Priority calculators (technical SEO audit, December 2026)', () => {
  const priority = [
    { slug: 'personal-loan-calculator', heading: 'How UK personal loan repayments are calculated', marker: '£202.29' },
    { slug: 'pcp-finance-calculator', heading: 'How PCP car finance and balloon payments work', marker: '£380.33' },
    { slug: 'fuel-cost-calculator', heading: 'What a journey costs in fuel', marker: '4.54609' },
    { slug: 'retirement-income-calculator', heading: 'What a pension pot pays you after tax', marker: '£268,275' },
  ];

  test('are indexable, self-canonical, in the sitemap and server-render their guide', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    for (const p of priority) {
      const res = await request.get(`/calculators/${p.slug}`, { maxRedirects: 0 });
      expect(res.status(), p.slug).toBe(200);
      const html = await res.text();
      expect(html, `${p.slug} must not be noindex`).not.toMatch(/<meta name="robots" content="[^"]*noindex/i);
      expect(res.headers()['x-robots-tag'] ?? '', p.slug).not.toContain('noindex');
      const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? '';
      expect(new URL(canonical).pathname, `${p.slug} canonical`).toBe(`/calculators/${p.slug}`);
      expect(sitemap, `${p.slug} in sitemap`).toContain(`/calculators/${p.slug}</loc>`);
      expect(html, `${p.slug} guide heading in SSR HTML`).toContain(p.heading);
      expect(html, `${p.slug} worked example in SSR HTML`).toContain(p.marker);
      expect((html.match(/<h1[\s>]/g) ?? []).length, `${p.slug} single h1`).toBe(1);
    }
  });

  test('fallback guides no longer carry unverified legal claims', async ({ request }) => {
    for (const slug of ['personal-loan-calculator', 'pcp-finance-calculator']) {
      const html = await (await request.get(`/calculators/${slug}`)).text();
      expect(html).not.toContain('CONC 3.5.7R');
      expect(html).not.toContain('58 days');
      expect(html).not.toContain('Total Amount Payable');
      expect(html).toContain('legislation.gov.uk');
    }
  });

  test('priority pages have no serious or critical axe violations', async ({ page }) => {
    const { default: AxeBuilder } = await import('@axe-core/playwright');
    for (const p of priority) {
      await page.goto(`/calculators/${p.slug}`);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${v.id}: ${v.nodes.length}`), p.slug).toEqual([]);
    }
  });
});
