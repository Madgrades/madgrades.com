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
| Uncached page load on the VPS | 20 to 50 ms typical, 250 ms worst | `npm run perf` (CI), scaled to the machine running it |
| JavaScript per island, gzipped, with what it loads up front | 30 KB at most | `npm run budgets` (CI) |
| All CSS, gzipped | 20 KB at most | `npm run budgets` (CI) |

Page loads uncached on the VPS, server side (set by the owner 2026-12-08):
20 to 50 ms typical, 250 ms at worst. Every page's API calls fit inside
that, so a page makes one call per list it shows, never one per item.

## Server render check

`npm run perf` in `v2/` (after `npm run build`; needs Docker) times the
server render of every page type at worst-case inputs, each a cache miss,
and fails when one is over budget. The pages, the budget, the machine
factor and the known exceptions are all in `v2/scripts/perf-budget.ts`.

- It starts `ghcr.io/madgrades/api-v2:latest` with course-db's latest
  release (kept in `~/.cache/madgrades-perf`, or `PERF_DATA_DIR`), with
  its own `api.sqlite` and site key, and the site key's rate limit lifted,
  since deep pages make more calls than a visitor's burst today.
- Every timed request goes to a fresh process of the production build, so
  the site's response cache is empty. A request for `/about` goes first,
  so the header's data (terms, subjects) is cached, as it is for almost
  every visit; "home, cold process" times a first request with nothing
  cached. One unmeasured pass over all pages first warms the API's
  database, as production's is warm, and finds the middle and last pages
  of paged lists from page 1's pagination.
- Each page is rendered 5 times and judged by its median: at most the VPS
  worst-case budget divided by the machine factor (250 / 5 = 50 ms), and
  the median of all pages' medians at most 50 / 5 = 10 ms.

### Machine factor: 5

The VPS takes about 5 times as long as the development machine (WSL2 on
the desktop) for the same page. A runner on other hardware needs its own
factor. 2026-12-08, staging's uncached renders (release db-2026-12-07)
against this check's medians on the development machine (db-2026-12-08),
both with the site as it was before #189 put each explore page in one call:

| Page | Staging | Here | Ratio |
| --- | --- | --- | --- |
| Course pages (PSYCH 202, CHEM 103) | 99 to 180 ms | 25 to 41 ms | 4 to 5 |
| Explore courses, deep page (55 there, 61 here) | 402 ms | 70 ms | 5.7 |
| Explore instructors, deep page (80 there, 96 here) | 598 ms | 120 ms | 5.0 |
| Search, words | 26 to 37 ms | 12 ms | 2 to 3 |
| Home | 6 ms | 7 ms | 1 |

Pages that wait on the API, which is where nearly all the time goes,
scale by 4 to 6, so 5 it is. The API's own estimate of 10 (for single
RPCs, Madgrades/api.madgrades.com#182) would fail pages that pass on the
VPS; pages that mostly render (home, search) scale by less, so for them 5
is strict. Recalibrate when the VPS or the runner changes.

### Known exceptions

Pages over budget when the check landed, or within 20% of it (timing
noise would fail them), are listed in `knownExceptions` with the issue
fixing each (Madgrades/api.madgrades.com#183 for deep pages and sorts,
#182 for statements per call and filters) and a ceiling of about 1.5 times
their slowest median then, so they can't get worse. Entries are only ever
removed: the check prints a notice when one passes, and a new slow page is
fixed, not added.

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
