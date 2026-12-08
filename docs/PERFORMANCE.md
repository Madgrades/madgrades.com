# Performance budgets

Set 2026-12-08 by the coordinator. Speed never drops a feature: parity with
v1 comes first, then these budgets.

## Budgets

Measured with Lighthouse (mobile, simulated throttling) against a
production build, on home, search, a course page and explore.

| Measure | Budget | Checked by |
| --- | --- | --- |
| Largest Contentful Paint | under 1.5 s | `npm run lighthouse` |
| Cumulative Layout Shift | 0 | `npm run lighthouse` |
| Total Blocking Time | under 100 ms | `npm run lighthouse` |
| Lighthouse performance score | 95 or more | `npm run lighthouse` |
| Server response (TTFB) on a local cache miss | under 200 ms | `npm run lighthouse` and timing a cold server |
| JavaScript per island, gzipped, with what it loads up front | 30 KB at most | `npm run budgets` (CI) |
| All CSS, gzipped | 20 KB at most | `npm run budgets` (CI) |

Page loads uncached on the VPS, server side (set by the owner 2026-12-08):
20 to 50 ms typical, 250 ms at worst. Every page's API calls fit inside
that, so a page makes one call per list it shows, never one per item.

## Rules that keep pages inside them

- Pages ship no JavaScript unless an island is on screen. Islands hydrate
  with `client:visible` or `client:idle` (the header search box). Islands
  are Preact (docs/DECISIONS.md).
- Lato is self-hosted, subset to Latin, `font-display: swap`, preloaded,
  with a size-adjusted fallback so the swap does not shift layout.
- HTML: `Cache-Control: public, max-age=300, s-maxage=86400,
  stale-while-revalidate=604800`. Fingerprinted `/_astro/` assets:
  `public, max-age=31536000, immutable` (the Node adapter sets it).
- A page's API calls run in parallel. Answers are cached in memory keyed by
  the data version from `GetVersion`.
- Astro prefetches links on hover. Ad slots reserve their size. Icons and
  the logo are inline SVG; no raster images above the fold. Small
  stylesheets are inlined.

## Measured

2026-12-08, production build (`npm run preview`) on the development
machine, local api-v2, median of three Lighthouse runs per page:

| Page | Score | LCP | CLS | TBT | TTFB | JS transferred (uncompressed) |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 100 | 1,053 ms | 0 | 0 ms | 3 ms | 25.8 KB |
| Search | 100 | 1,054 ms | 0 | 0 ms | 3 ms | 28.7 KB |
| Course | 100 | 1,203 ms | 0 | 0 ms | 4 ms | 26.5 KB |
| Explore | 100 | 1,353 ms | 0 | 0 ms | 3 ms | 28.7 KB |

Bundles: search box 9.7 KB and pickers 9.1 KB gzipped with the Preact
renderer; all CSS 9.9 KB gzipped. Cold server, first request of each page:
9 to 199 ms. The very first request (178 ms) also loads the term and subject
lists; explore sorted by average class size is the slowest (199 ms) because
the API cannot sort by it and the site reads the whole list.

Lighthouse needs the API and a data release, so it runs locally, not in CI.
