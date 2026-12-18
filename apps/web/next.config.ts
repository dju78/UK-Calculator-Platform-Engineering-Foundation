import type { NextConfig } from "next";

const baseSecurityHeaders = [
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on'
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload'
  },
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block'
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
    key: 'Referrer-Policy',
    value: 'origin-when-cross-origin'
  }
];

const standardHeaders = [
  ...baseSecurityHeaders,
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN'
  },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'self';"
  }
];

const embedHeaders = [
  ...baseSecurityHeaders,
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors *;"
  }
];

type Redirect = { source: string; destination: string; permanent: boolean };

/**
 * Permanent (308) redirects from non-canonical calculator and category URLs,
 * generated from the same published registry the pages use.
 *
 * These are resolved by the router before rendering. The page-level
 * permanentRedirect() calls remain as a fallback, but a redirect thrown during
 * render was observed (Next 16.3.2, `next start`) to emit the Location header
 * twice; config redirects emit it exactly once.
 */
async function canonicalRedirects(): Promise<Redirect[]> {
  const registry = await import("../../dist/packages/calculator-registry/src/index.js");
  const engine = await import("../../dist/packages/calculation-engine/src/engine.js");
  const live = registry.publishedRegistry(engine.implementedCalculatorIds()) as Array<{
    id: string;
    slug: string;
    category: string;
  }>;

  const out: Redirect[] = [];
  const seen = new Set<string>();
  const add = (source: string, destination: string) => {
    if (source === destination || seen.has(source)) return;
    seen.add(source);
    out.push({ source, destination, permanent: true });
  };

  for (const calc of live) {
    const destination = `/calculators/${calc.slug}`;
    add(`/calculators/${calc.id}`, destination);
    add(`/calculators/${calc.id.toLowerCase()}`, destination);
  }

  for (const category of new Set(live.map((c) => c.category))) {
    const kebab = category
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const canonical = `/category/${encodeURIComponent(category.toLowerCase())}`;
    if (encodeURIComponent(kebab) !== encodeURIComponent(category.toLowerCase())) {
      add(`/category/${kebab}`, canonical);
    }
  }
  return out;
}

const nextConfig: NextConfig = {
  experimental: {
    externalDir: true,
  },
  async redirects() {
    return canonicalRedirects();
  },
  async headers() {
    return [
      {
        source: '/embed/:path*',
        headers: embedHeaders,
      },
      {
        source: '/((?!embed).*)',
        headers: standardHeaders,
      },
    ];
  },
};

export default nextConfig;
