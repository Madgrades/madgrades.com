# Performance budgets

Set 2026-12-08 by the coordinator. Speed never drops a feature: parity with
v1 comes first, then these budgets.

## Budgets

Measured with Lighthouse (mobile, simulated throttling) against a
production build, on home, search, a course page and explore.

| Measure | Budget | Checked by |
| --- | --- | --- |
| Click to first paint, real visitors | 50 ms median | GA4 `FCP` events (`navigation_type` splits prerendered clicks from cold loads) |
| Server render on the VPS, uncached | 10 to 20 ms median, 250 ms worst | `npm run perf` (CI), scaled to the machine running it |
| Largest Contentful Paint | under 1.5 s | `npm run lighthouse` |
| Cumulative Layout Shift | 0 | `npm run lighthouse` |
| Total Blocking Time | under 100 ms | `npm run lighthouse` |
| Lighthouse performance score | 95 or more | `npm run lighthouse` |
| Server response (TTFB) on a local cache miss | under 200 ms | `npm run lighthouse` and timing a cold server |
| JavaScript per island, gzipped, with what it loads up front | 30 KB at most | `npm run budgets` (CI) |
| CSS each page carries (inlined), gzipped | 20 KB at most | `npm run budgets` (CI) |
| HTML of one page, gzipped, CSS included | about 50 KB at most | `curl` and `gzip -9` on the largest course page |

Page loads uncached on the VPS, server side (set by the owner 2026-12-08,
tightened the same day): 10 to 20 ms median, 250 ms at worst; it was 20 to
50 ms typical. Every page's API calls fit inside that, so a page makes one
call per list it shows, never one per item.

Click to first paint (set by the owner 2026-12-08): 50 ms median, measured
from real visits (FCP from the click; for a prerendered page, from its
activation). See "Click to first paint" below.

## Click to first paint

A click should show the next page without waiting on the network. Three
things do it (#196, docs/DECISIONS.md):

- **Prerender on intent.** Every internal link starts loading after 80 ms
  of hover, on keyboard focus and on touchstart (`src/site/prefetch-on-touch.ts`;
  Astro's hover strategy never fires on touch). Chromium browsers prerender
  the page through Speculation Rules (`experimental.clientPrerender`), so
  the click only activates it. Other browsers prefetch the HTML, and the
  click reuses it from the HTTP cache (`public, max-age=300`). Nothing is
  fetched for links merely on screen, which would spend the API's rate
  limits. A link opts out with `data-astro-prefetch="false"`.
- **No stylesheet requests.** Each page's CSS is inlined in its HTML
  (`build.inlineStylesheets: "always"`), so first paint needs only the
  HTML.
- **Real-user timing.** With `GA4_ID` set, `src/site/web-vitals.ts` sends
  `FCP`, `LCP` and `TTFB` events (value in ms, plus `metric_rating` and
  `navigation_type`). Register `metric_rating` and `navigation_type` as
  event-scoped custom dimensions in GA4 to split the medians.

Measured 2026-12-08 on the development machine, production build, headless
Chromium with 50 ms of added latency, click on a course link (PSYCH 202)
from `/explore`, median of 5 (FCP from the click). DevTools disables
prerendering, so these are the prefetch path; a prerendered click paints
sooner still.

| | Before (main) | After |
| --- | --- | --- |
| Hovered 1 s, then clicked | 76 ms | 32 ms |
| Clicked without hovering | 148 ms | 100 ms |

HTML per page, gzipped, before and after inlining CSS (the stylesheets it
replaced were 2 to 4 requests per page):

| Page | Before | After |
| --- | --- | --- |
| Home | 12.3 KB | 16.7 KB |
| Search | 6.5 KB | 10.1 KB |
| Course, PSYCH 202 (largest) | 21.7 KB | 27.3 KB |
| Explore courses | 12.0 KB | 16.8 KB |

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

- Pages ship no JavaScript unless an island is on screen, apart from the
  link prefetch script (about 3 KB gzipped) and, with GA4 on, the timing
  library (2.3 KB gzipped, loaded after the page). Islands hydrate
  with `client:visible` or `client:idle` (the header search box). Islands
  are Preact (docs/DECISIONS.md).
- Lato is self-hosted, subset to Latin, `font-display: swap`, preloaded,
  with a size-adjusted fallback so the swap does not shift layout.
- HTML: `Cache-Control: public, max-age=300, s-maxage=86400,
  stale-while-revalidate=604800`. Fingerprinted `/_astro/` assets:
  `public, max-age=31536000, immutable` (the Node adapter sets it).
- A page's API calls run in parallel. Answers are cached in memory keyed by
  the data version from `GetVersion`.
- Links prerender on hover, focus and touch (see "Click to first paint").
  Ad slots reserve their size. Icons and the logo are inline SVG; no raster
  images above the fold. All CSS is inlined in the page.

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
