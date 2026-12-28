# Performance budgets

Set 2026-12-08 by the coordinator. Speed never drops a feature: parity with
v1 comes first, then these budgets.

## Budgets

Measured with Lighthouse (mobile, simulated throttling) against a
production build, on home, search, a course page and explore.

| Measure | Budget | Checked by |
| --- | --- | --- |
| Click to first paint, real visitors | 50 ms median | GA4 `FCP` events (`navigation_type` splits clicks within the site from reloads and back-forward visits) |
| Server render on the VPS, uncached | 10 to 20 ms median, 250 ms worst | `npm run perf` (CI), scaled to the machine running it |
| Largest Contentful Paint | under 1.5 s | `npm run lighthouse` |
| Cumulative Layout Shift | 0 | `npm run lighthouse` |
| Total Blocking Time | under 100 ms | `npm run lighthouse` |
| Lighthouse performance score | 95 or more | `npm run lighthouse` |
| Server response (TTFB) on a local cache miss | under 200 ms | `npm run lighthouse` and timing a cold server |
| JavaScript per island, gzipped, with what it loads up front | 30 KB at most, in at most 3 files over 2 rounds of requests, the second already loaded with the page | `npm run budgets` (CI) |
| CSS each page carries (inlined), gzipped | 20 KB at most | `npm run budgets` (CI) for the CSS every page of a route has; the `budget` project (CI `e2e` job) for all a served page has, rules written only with a part included (`v2/scripts/html-budgets.ts`) |
| HTML of one page, gzipped, CSS included | each page type's size on the e2e fixture on 2026-12-12 plus about 5%: 90.3 KB for the largest course page (PSYCH 202, rebased on 2026-12-13 when the enrollment rank, students enrolled each term and the GPA trend launched), 66.9 KB for the COMP SCI subject page (rebased on 2026-12-18 when students enrolled each term launched on subject pages), 25.5 to 38.2 KB for the others; pages and parts still in Labs are checked with their flag on (`v2/scripts/html-budgets.ts`, #753) | `npm run e2e:hermetic` (CI `e2e` job, the `budget` project); `BUDGET_SITE_URL=<site> npm run budgets` against any running build |
| Heavy pages' HTML, raw, and warm render (PSYCH 202, COMP SCI, an instructor on the e2e fixture) | per page in `v2/e2e/page-budget.spec.ts`, about 10% over their size on 2026-12-10 (PSYCH 202: about 5% over its 705 KB on 2026-12-13, after the launches above; COMP SCI: about 5% over its 541 KB with students enrolled each term), and render times about twice theirs | `npm run e2e:hermetic` (CI `e2e` job), as the `budget` project once every other spec is done; alone: `npm run e2e:hermetic -- --project=budget --no-deps` |

`npm run budgets` marks any size past 90% of its budget with a warning
(`⚠`, and a GitHub annotation in CI) and still passes, so a pull request
sees a limit coming before the one that trips it. Popups that open only on
a click load their styles with their script, not in the page's inline CSS:
the share drawer and the course compare picker (2026-12-11, which took the
course page from 20.0 KB to 19.3 KB).
Rules only some pages render (compare mode, a grade chart of two series,
the non-letter breakdown, the GPA trend and equation, course tags,
enrollment history) live in a
`*-css.ts` string and are written into the page only where that part
renders, through `minifyCss` (`v2/src/ui/inline-style/minify-css.ts`),
which drops comments and spaces. They still count toward the page's 20 KB:
with every lab on, the largest of 300 sampled course pages went from 20.2
to 19.9 KB when the two-series rules moved out (2026-12-25).

Page loads uncached on the VPS, server side (set by the owner 2026-12-08,
tightened the same day): 10 to 20 ms median, 250 ms at worst; it was 20 to
50 ms typical. Every page's API calls fit inside that, so a page makes one
call per list it shows, never one per item.

Click to first paint (set by the owner 2026-12-08): 50 ms median, measured
from real visits (FCP from the click), reached through fast server
renders and loading a link when it is pressed, never earlier (hover,
focus or on screen; owner, 2026-12-08). See "Click to first paint" below.

## Click to first paint

A click should show the next page about as soon as its HTML arrives
(#196, #199, docs/DECISIONS.md):

- **Fast server renders.** Pages render on the server in 10 to 20 ms
  median (`npm run perf`).
- **Prerender on press, not hover** (#241). A pointerdown (mouse, pen or
  touch) on an internal link prerenders its page through the Speculation
  Rules API (`src/site/load-on-press.ts`), so the 80 to 150 ms between
  press and click overlaps the wait for the server, and the click shows a
  page already rendered. A press almost always becomes a click, so pages
  visitors do not open are not downloaded; hover, focus and on-screen
  loading stay off (#199). Skipped: other sites, downloads, `/lang`, other
  mouse buttons and presses with a modifier key. Chromium browsers only;
  Safari and Firefox load on click as before (docs/DECISIONS.md says why).
  A prerendered page loads GA4 and AdSense only once shown.
- **Almost no stylesheet requests.** Each page's CSS is inlined in its HTML
  except the few files Astro keeps apart (`build.inlineStylesheets:
  "auto"`): the layout's, 4.4 KB gzipped. A long-cached external
  stylesheet for the shared CSS was measured against it and lost (see
  "Page weight" below).
- **Real-user timing.** With analytics on (`GA4_ID`), `src/site/web-vitals.ts`
  sends `FCP`, `LCP` and `TTFB` events through gtag (value in ms, plus
  `metric_rating` and `navigation_type`). Register `metric_rating` and
  `navigation_type` as event-scoped custom dimensions in GA4 to split the
  medians. Vitals are sampled per page view (`WEB_VITALS_SAMPLE`, 0.2 by
  default): a page view sends all three events or none, each with a
  `sample_rate` parameter, so event counts are divided by it and medians
  need no change (docs/DECISIONS.md, "Web vitals sampled at 20%").

Measured 2026-12-08 on the development machine, production build, headless
Chromium with 50 ms of added latency, click on a course link (PSYCH 202)
from `/explore`, median of 5 (FCP from the click), without prefetch:
148 ms before inlining CSS, 100 ms after.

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

### Pages in Labs

A timed page can name the Labs flags it needs (`labs` in
`v2/scripts/perf-budget.ts`). The majors list, a typical major, PSYCH 202
with every lab on and a catalog tag's list are timed. The largest major and
the requisites pages with the most courses are not yet: on 2026-12-24, on a
busy machine, they took about 1.5 and 2 times as long as PSYCH 202, which
is over the budget. They are added once they are faster, before launch.

### Known exceptions

Pages over budget when the check landed, or within 20% of it (timing
noise would fail them), are listed in `knownExceptions` with the issue
fixing each (Madgrades/api.madgrades.com#183 for deep pages and sorts,
#182 for statements per call and filters) and a ceiling of about 1.5 times
their slowest median then, so they can't get worse. Entries are only ever
removed: the check prints a notice when one passes, and a new slow page is
fixed, not added. The explore and search entries went on 2026-12-08, when
those pages moved to one page method each (DECISIONS.md, "Explore and
search get page methods").

## Rules that keep pages inside them

- Pages ship no JavaScript unless an island is on screen, apart from the
  timing library with GA4 on (2.3 KB gzipped, loaded after the page). Islands hydrate
  with `client:visible` or `client:idle` (the header search box). Islands
  are Preact (docs/DECISIONS.md).
- Islands share one runtime chunk (Preact, hooks, the JSX runtime, the
  suggestions client, the ui primitives and components islands share, such
  as the close button and icon, the number formats, Vite's preload helper;
  `integrations/island-runtime-chunk.ts`), which the layout's script
  imports, so it downloads with the page and a hydrating island fetches
  only its own file and the renderer, in parallel. Without it Rolldown
  split that code into five files of 0.3 to 4.6 KB fetched one round after
  the island's file. Domain code no island imports stays out of it, in
  its page script's chunk (`pageScriptOnlyModules`: the share drawer's QR
  code and citations, loaded when Share opens, and the directory filter's
  text matching); `src/island-runtime.test.ts` fails once an
  island imports one of them.
- Third parties stay off the critical path (#233, #286). gtag.js loads
  after the load event, then 3 s, then idle (docs/DECISIONS.md, "No
  Cloudflare Zaraz"); its calls queue in `dataLayer` until then. AdSense
  loads only on pages with an ad slot (search and courses), after load,
  the visitor's first scroll or tap on the page, and once the slot is
  within 400 px of the screen; the slot's height is reserved, so CLS stays 0.
- A picker's choices are in the page once: the island reads them from the
  native select the server renders (`option-select-native.astro`), not
  from props as well.
- Islands get only what first paint needs as props. Data used later (the
  search box's subject abbreviations, the home box's typed examples) is a
  JSON file named by a hash of its contents (`src/site/hashed-json.ts`),
  immutable for a year, fetched on focus or after hydration.
- Chart markup keeps coordinates to a tenth of a view box unit and
  percentages to a hundredth (`src/ui/chart-geometry`), draws repeated
  shapes (grid lines, dots) as one path, and leaves values most elements
  share to the stylesheet.
- Scoped styles use Astro's `class` strategy: an `astro-*` class joins
  each element's class attribute instead of a `data-astro-cid-*`
  attribute, with the same specificity.
- Single preloaded web font: headings, names and big numerals use the Latin
  subset of `Source Serif 4` (50 KB `.woff2`), preloaded in `<head>` with
  `font-display: optional` (`v2/src/theme/fonts.css`), so cold loads never
  swap mid-read and warm navigations paint from cache with CLS 0. Body text
  and controls use the system font stack (`--font-sans`). Automated CLS
  checks (`v2/e2e/cls.spec.ts`) enforce `CLS < 0.001` on desktop and phone.
- HTML: English pages are `public, max-age=0, s-maxage=3600,
  stale-while-revalidate=3600`, so Cloudflare's nearest location answers
  repeat loads of course, subject and instructor pages (a Cache Rule makes
  their HTML cacheable; Chinese pages,
  cookies, errors and `/lang` are `private, no-store`; docs/DEPLOYMENT.md,
  "Edge cache"). Fingerprinted `/_astro/` assets: `public,
  max-age=31536000, immutable` (the Node adapter sets it), and each image
  keeps the previous week's so pages cached before a deploy still load.
- A page's API calls run in parallel. Answers are cached in memory keyed by
  the data version from `GetVersion`, and warmed after a release or a
  restart (see "Cache warm-up").
- Links load on press only (see "Click to first paint").
  Ad slots reserve their size. Icons and the logo are inline SVG; no raster
  images above the fold. CSS is inlined in the page, apart from the files
  named under "Click to first paint".

## Cache warm-up

The site's API cache is keyed by the data version, so every course-db
release (13 in 24 hours on 2026-12-11) and every restart used to leave the
next visitors with cold pages. Now the site fills it itself
(`src/api/server/cache-warmup.ts`, #752, docs/DECISIONS.md):

- **What:** about 40 pages: home, explore, the pages visitors asked for
  most (majors included, once they are on for everyone) since the server started (counted in memory by path; queries are
  left out, since most make the same API calls as the plain page), then the
  courses, subjects and instructors with the most students graded, taken
  in turn.
- **How:** each page is rendered through the server itself, a request to
  `127.0.0.1` with a token new on each start, 2 at a time, so live renders
  are never queued behind more than two. In the API's limits it counts as
  one network of its own, the site's own address (about 41 pages of its
  60-page burst, refilling 1 a second). `/healthz` asks `GetVersion` from
  the same address, once a second while a container starts, so the two
  share that bucket.
- **A new release:** when `GetVersion` answers one, the site fills a
  second cache generation for it while visitors keep reading the
  generation they have, then moves them to it in one step, at most 60 s
  later; at the limit the warm-up is aborted, so it can't run into the
  next one. A warm-up takes about 1 to 2.5 s on the development machine.
- **Releases can still mix, as on main.** api-v2 serves the new release
  as soon as it has it, so a visitor's cache miss during the warm-up
  loads new data and keeps it under the old version, as a miss already
  does in the up to 60 s before the version check notices a release. The
  warm-up adds its few seconds to that window and nothing else; a render
  running across the switch can also take answers from both generations,
  as on main. A warm-up render of a release already replaced is loaded
  but not kept.
- **A restart:** the same pages render just after the server starts
  listening; the first visitors who arrive before it finishes get the
  cold pages they always did.
- Off for `npm run perf` and the e2e run (`CACHE_WARMUP=false`), which
  need an empty and a steady cache.

### Measured, 2026-12-12 (#752)

Production build on the development machine against api-v2 (image of
2026-12-12, no rate limit), TTFB with curl, 3 runs per setting, warm-up off
(as main) and on. Restart: the visitors arrive 3 s after the server
listens. Release swap: after a minute of traffic on release A, api-v2
moves to release B, the site's next version check runs, and the visitors
arrive 3 s later. "Top" is home, the 12 courses with the most students
graded and the top 4 instructors (17 pages); "other" is 10 courses ranked
about 26 to 35, which only the traffic count can pick.

| Visitors | Off: median, p90, max | On: median, p90, max | Served from the cache (on) |
| --- | --- | --- | --- |
| Top pages after a release swap | 21.6, 42.0, 72.9 ms | 11.4, 23.1, 35.3 ms (median -47%) | 51 of 51 (off: 0) |
| Other pages after a release swap, visited before it | 29.6, 51.6, 97.4 ms | 18.6, 39.5, 55.3 ms (median -37%) | 30 of 30 (off: 0) |
| Top pages after a restart | 21.5, 52.3, 135.4 ms | 8.4, 10.9, 12.5 ms (median -61%, max -91%) | 51 of 51 (off: 0) |
| Other pages after a restart | 28.3, 52.7, 68.9 ms | 17.3, 36.9, 48.9 ms (no change expected; noise) | 0 of 30 |

The last row is noise: the warm-up doesn't render those pages, and an
independent rerun of the same script measured them 74% slower with it on.
The same rerun measured the top pages after a release swap 76% faster
(34.0 to 8.2 ms median).

The VPS takes about 5 times as long as this machine ("Machine factor"),
so a first visitor's wait after a release drops by tens of milliseconds
there, more on the heaviest pages.

## Page weight of the largest majors

A major's page names every course the Guide lists for it. The largest,
Elementary Education and Special Education, was 95.4 KB gzipped on
2026-12-24 with every course in the data. Its rows now link a course by its
short address (`/courses/<code>`, the canonical one) without the title in
the link, which took it to 84.3 KB, and Computer Sciences, BS from 29.3 to
28.4 KB. The folded parts stay in the page rather than load when opened, so
find in page and crawlers see every course
(docs/DECISIONS.md).

## Long lists render as one string

Astro writes every expression, attribute and component of a template to
the response as its own chunk, and each chunk costs about as much as a
hundred bytes of HTML. A course page with 60 terms and 50 instructors made
over 20,000 of them, most of its render. Rows that repeat are built as one
string with `markup` from `src/ui/markup/markup.ts`, which escapes every
value, and rendered with `set:html`:

- per-term citation lists (`src/ui/source-attribution/citation-rows.ts`),
  each row's GPA equation included (`src/domain/grades/gpa-equation.ts`);
- the course page's instructor tiles
  (`src/features/course/course-instructors/instructor-tiles.ts`);
- the GPA chart's bars, columns, ticks and table rows
  (`src/ui/gpa-chart/gpa-chart-rows.ts`);
- the instructor timeline's rows
  (`src/features/instructor/instructor-timeline/timeline-rows.ts`).

Elements built that way carry no scoped style class, so their styles are
global or `:global()` under a scoped parent. Where most of a component is
built that way, its `<style is:global>` ends each compound selector in
`:is(.<root>, .<root> *)`, which stands in for the scope class with the
same specificity, so the cascade is unchanged. Icons come from `iconMarkup`
(`src/ui/icon/icon-markup.ts`), so rows built as strings draw the same
icons as `Icon`.

What every row draws the same is defined once, so a row carries no copy
of it:

- an icon in each of hundreds of rows (the report flag) is a CSS mask on
  the row's link, one rule for the page
  (`src/ui/term-report-link/term-report-flag.css`, #955), so the link
  holds no element. It is filled with the link's colour, and with
  `LinkText` in forced colours; a test keeps its data URL the same shapes
  as the icon;
- each instructor tile's midline, baseline and grade labels are one `<g>`,
  drawn by every tile with `<use>`; the tile adds only its bars (#753).

The defining `<svg>` has `style="display:none"`: the `hidden` attribute does
not hide SVG, and an undrawn SVG still takes 300 by 150 pixels.
`e2e/course.spec.ts` checks every reference on PSYCH 202 resolves.

A per-term "Report a data issue" link carries its term, GPA, PDF pages and
CSV lines as data attributes; the page's entity is on its root
(`reportEntityAttributes`) and the prefilled `mailto:` is built on click
(`src/ui/term-report-link/`). Each was a 1 KB `mailto:` before, 240 of them
on a course page.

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
With `GA4_ID` and `ADSENSE_CLIENT` set on the server it measures analytics
and ads too (GA4's hits are blocked) and prints, per page, what blocked the
main thread by script. Its JS budget counts the site's own scripts.

### Total Blocking Time, 2026-12-08 (#233)

Local Lighthouse 13.6, mobile, simulated throttling, median of three runs.
Staging is the site as deployed; "before" and "after" are this machine's
production build with GA4 and AdSense configured.

| Page | Staging | Before | After | After, no GA4 or AdSense |
| --- | --- | --- | --- | --- |
| Home | 807 ms | 540 ms | 146 ms | 0 ms |
| Course (PSYCH 202) | 668 ms | 598 ms | 167 ms | 0 ms |
| Explore | 945 ms | 505 ms | 275 ms | 27 ms |
| Search | 783 ms | 261 ms | 280 ms | 24 ms |
| About | 467 ms | 228 ms | 159 ms | 0 ms |

Before, nearly all of it was third-party: gtag.js 150 to 390 ms and
AdSense (adsbygoogle.js, show_ads_impl loaded two or three times, Funding
Choices, lidar) 200 to 750 ms on every page. The site's own scripts had no
long tasks. After, AdSense runs on search only, and what remains is
gtag.js's single long task (150 to 280 ms, parsing and running about
190 KB). Loading it later still lands inside Lighthouse's trace; it is
over budget until GA4 is loaded on interaction, in a worker, or not at
all, which is the owner's call.

### Press to paint and gtag.js in a worker, 2026-12-08 (#241)

Click to first paint, local production build, headless Chromium with no
DevTools attached (DevTools turns prerendering off), a course link pressed
on `/explore/courses` and released 100 ms later, the course page's HTML
held back 50 or 150 ms to stand in for the network, median of 5:

| Server and network wait | Load on click | Prerender on press | Client router with tap prefetch |
| --- | --- | --- | --- |
| 50 ms | 100 ms | 21 ms | 28 ms |
| 150 ms | 198 ms | 97 ms | 88 ms |

On staging (site-v2 2d2bfe7, through Cloudflare from the development
machine, release 100 ms after press, 7 runs), click to first paint was
85 ms median loading on click and 30 ms prerendering on press; the
pressed page's request started 2 to 6 ms after the press and its
response arrived 80 to 90 ms later, before the release.

The client router was tried and not kept (docs/DECISIONS.md).

Total Blocking Time with GA4 and AdSense configured, local Lighthouse,
median of three, before and after this change (gtag.js still on the main
thread): home 181 to 165 ms, search 266 to 269 ms, course 623 to 169 ms
(the 623 was one noisy run), explore 163 to 169 ms, about 200 to 163 ms.
The press script adds 0.5 KB gzipped to the layout's script, which puts
home and about at 30.4 KB of the site's own JavaScript (uncompressed) in
Lighthouse's check, just over its 30 KB.

Partytown was tried for gtag.js and not kept: with gtag.js in its worker,
a two-page visit sent GA4 one event in all (a web vital forwarded from the
first page): no `page_view` for either page, no other vitals and no
`user_engagement`, where the idle loader sends all of them. Audience
numbers matter more than TBT, so gtag.js stays on the main thread, loaded
after the load event when idle.

### gtag.js after load, 2026-12-08 (#286)

Local production build with `ANALYTICS=gtag` and a GA4 property against
`ANALYTICS=off`, hermetic api-v2 (the e2e fixture), Lighthouse 13.6
mobile, simulated throttling, median of 5 runs per page (GA4's collect
requests blocked). "gtag main thread" is Lighthouse's bootup time for
gtag.js (parse, compile and run) when it loaded inside the trace.

| Page | Off: score, LCP, TBT | gtag on idle after load | gtag 1 s after load | gtag 3 s after load (kept) |
| --- | --- | --- | --- | --- |
| Home | 100, 921 ms, 0 ms | 98, 920 ms, 155 ms | 99, 917 ms, 129 ms | 100, 919 ms, 0 ms |
| Course | 100, 1,231 ms, 0 ms | 98, 1,249 ms, 141 ms | 98, 1,225 ms, 171 ms | 100, 1,232 ms, 0 ms |
| Explore | 100, 932 ms, 0 ms | 99, 923 ms, 145 ms | 97, 921 ms, 186 ms | 100, 922 ms, 0 ms |

gtag main thread, median: 246 to 252 ms on idle after load (227 to 303 ms
across runs), almost all of it one long task; 229 to 293 ms at 1 s. At 3 s
Lighthouse has finished before gtag.js loads (0 of 15 runs saw it), so the
kept setting costs the measured page nothing, and the same 230 to 300 ms
task runs later on a phone, while the visitor reads. LCP is the same in
every column: gtag.js never touched paint.

### Edge cache, 2026-12-08 (#242)

Time to first byte for an English course page on staging
(`/courses/e93114a0-6e8a-35fa-9153-a4cd091e9943`), fetched with curl from
the development machine with a Chrome User-Agent and `Accept: text/html`,
a new connection each time. MISS is 10 fetches, each with its own `?v=N`
so the edge passes it to the origin; HIT is 10 fetches of one URL already
in the edge cache.

| | Median TTFB | Range | Median after the TLS handshake |
| --- | --- | --- | --- |
| MISS (origin renders) | 158 ms | 113 to 200 ms | 87 ms |
| HIT (Cloudflare answers) | 97 ms | 71 to 115 ms | 31 ms |

The handshake to Cloudflare is about 50 ms either way, so a HIT saves the
origin round trip and render, about 55 ms here and more for visitors
farther from the origin.

Cloudflare raises the browser `max-age=0` to `max-age=3600` (the Cache
Rule leaves browser TTL at the zone default), so a browser can reuse an
English page for an hour, not the 6 minutes the edge keeps it. `Vary:
Accept-Language, Cookie` still makes a browser refetch when its language
or `lang` cookie changes, and carried `/_astro/` files keep that page's
scripts loading.

### Long lists as one string, 2026-12-10 (#546)

Warm renders (every API answer cached), production build against api-v2
with release db-2026-12-11, time to the last byte, median of two rounds of
100 requests on the development machine, before and after #553, #554, #555
and #558:

| Page | Before | After | HTML raw before | HTML raw after |
| --- | --- | --- | --- | --- |
| Course, STAT 301 | 13.8 ms | 7.6 ms (-45%) | 713 KB | 521 KB (-27%) |
| Course, PSYCH 202 | 18.8 ms | 8.2 ms (-56%) | 870 KB | 625 KB (-28%) |
| Subject, Accounting and Information Systems | 9.4 ms | 7.0 ms (-26%) | 636 KB | 482 KB (-24%) |
| Subject, COMP SCI | 15.6 ms | 13.5 ms (-13%) | 904 KB | 744 KB (-18%) |
| Instructor, Erlin Barnard | 7.5 ms | 5.4 ms (-29%) | 683 KB | 497 KB (-27%) |
| Home | 2.1 ms | 2.0 ms | 125 KB | 123 KB |

A CPU profile of the course page before showed Astro's chunk writes,
UTF-8 encoding and garbage collection as over a third of the busy time,
with 20,622 chunks per render; after, 1,199. What is left scales with the
bytes: the inlined CSS (124 KB raw on a course page, 20 KB gzipped), three
lists of 60 citations, the GPA table and the instructor tiles. The subject
page's course cards are the next list to build as one string.

### Shared chart parts by reference, 2026-12-11 (#753)

PSYCH 202's HTML, production build, before and after instructor tiles drew
their axes and labels and rows their report flag by reference (`gzip -9`;
KB is 1,024 bytes). The e2e fixture and release db-2026-12-11 on
`api-v2:latest` give the same bytes for this course: the fixture keeps
each of its courses whole.

| Measure | Before | After |
| --- | --- | --- |
| HTML raw | 678.2 KB | 617.9 KB (-9%) |
| HTML gzipped | 75.5 KB | 74.8 KB (-1%) |
| LCP, throttled phone, median of 9 | 1,072 ms | 1,072 ms (0%) |
| Warm render, median of 2 rounds of 200 | 9.9 ms | 9.6 ms (-3%) |

Where the 60.3 KB raw went: the tiles' shared midline, baseline and six
grade labels, 38.0 KB (124 tiles, less 1.8 KB of definitions); bars styled
from `.ci-chart rect` (now `.gc rect`) instead of a class on each, 11.0 KB; the report flag
in 240 rows, 11.3 KB (less its 137-byte symbol, which every page now
carries). Gzip had already squeezed most of that repetition, so the wire
saving is small and LCP, which is the heading and arrives early, did not
move; what drops is what the phone parses. LCP is local Playwright with a
390 by 844 viewport, 150 ms latency, 1.6 Mbps and 4x CPU, behind a gzip
proxy standing in for the edge. Other pages: COMP SCI 577 -4% raw (534.7 to
513.4 KB), the COMP SCI subject page -3% (449.5 to 438.1 KB), an instructor
-1%, pages with no rows +137 bytes.

Screenshots of PSYCH 202, COMP SCI 577, the subject and an instructor page,
desktop and Pixel 7, light and dark, every tile shown and every list open,
are pixel-identical before and after in Chromium.

The gzipped HTML budgets had been set on 2026-12-08, when PSYCH 202 was
104.5 KB raw, and only ran by hand (`BUDGET_SITE_URL`), so every page went
over them unnoticed: the course page grew to about 680 KB raw with the
per-term source citations and report links in three lists of up to 60
terms, a GPA calculation typeset in MathML for each term, the GPA table
view and the instructor small multiples. They are now each page's size on
the e2e fixture plus about 5%, and the `budget` project checks them in CI
(2026-12-12, after merging main):

| Page | Measured | Budget |
| --- | --- | --- |
| Home | 28.3 KB | 29.7 KB |
| Course PSYCH 202 | 75.6 KB | 79.4 KB |
| Subjects (`/explore/courses` redirects here since #782; was search, 32.6 KB, budget 34.3 KB) | 36.4 KB | 38.2 KB |
| Instructors (#782) | 26.7 KB | 28.0 KB |
| Search ("psych") | 28.7 KB | 30.1 KB |
| About | 24.3 KB | 25.5 KB |
| Subject COMP SCI | 52.1 KB | 54.8 KB |
| Instructor Marc Renault | 34.4 KB | 36.2 KB |

The instructor is Marc Renault because the one the old check named is not
in the fixture.

Not done, and why:

- Inline style attributes are 5.3 KB of this page, all per-element data
  (column positions, mark heights); the 118 KB counted as inline styles is
  the inlined stylesheet (19.3 KB gzipped, inside its budget).
- Lazy tiles or lists: 118 of the tiles sit behind a show-all toggle that
  works without JavaScript, and the citation lists are closed `<details>`
  that crawlers, screen readers and find-in-page read; loading either
  later needs JavaScript and would drop them for those visitors.

### Page weight, 2026-12-08 (#253)

HTML per page type, production build against a local api-v2 with
release db-2026-12-08, before and after (`gzip -9`):

| Page | Raw before | Raw after | Gzipped before | Gzipped after |
| --- | --- | --- | --- | --- |
| Home | 61.7 KB | 43.5 KB | 16.8 KB | 12.0 KB |
| Course (PSYCH 202) | 136.9 KB | 104.5 KB | 25.6 KB | 20.4 KB |
| Explore courses | 70.5 KB | 54.7 KB | 16.9 KB | 13.1 KB |
| Search ("psych") | 64.9 KB | 49.8 KB | 16.6 KB | 12.8 KB |
| About | 47.3 KB | 33.9 KB | 13.0 KB | 10.5 KB |
| Subject (COMP SCI) | 132.9 KB | 98.8 KB | 23.3 KB | 17.7 KB |
| Instructor | 54.5 KB | 39.9 KB | 13.7 KB | 11.2 KB |

Where it came from: the search box's props (the subject map, 9 KB raw
of HTML-escaped JSON on every page, 12 KB with the home page's examples)
now load on use; chart coordinates with 15 digits, one element per grid
line and per dot, and per-column styles most columns share (the course
page's GPA chart went from about 42 KB to 30 KB raw); a
`data-astro-cid-*` attribute on each of 540 elements; five stroke
attributes on every icon; the logo's path twice per page at three
decimals; three unused tokens.

Per-page CSS already works: each page carries only the styles of the
components it imports. What remains is used, apart from components a
page imports but renders only sometimes (the course comparison, the
sponsor banner, the search page's compare banner, 0.3 to 1.3 KB raw
each), which Astro cannot tell apart.

**Inline CSS or a cached base stylesheet.** The CSS all pages share
(tokens, the reset, header, footer, search box) is 11.5 KB raw, 2.9 KB
gzipped. Moved into one immutable external stylesheet, it takes 2.1 to
2.5 KB gzipped off every page's HTML and adds a render-blocking request on
a first visit. Measured with the saved pages served gzipped, headless
Chromium at a phone viewport with DevTools throttling, FCP of PSYCH 202,
median of 9:

| Network | Inline, first visit | External, first visit | Inline, after explore | External, after explore |
| --- | --- | --- | --- | --- |
| 60 ms, 9 Mbps | 72 ms | 144 ms | 72 ms | 72 ms |
| 150 ms, 1.6 Mbps | 192 ms | 344 ms | 200 ms | 188 ms |

The external sheet costs a round trip on a first visit (72 to 152 ms) and
saves at most 12 ms on later ones, so on a slow phone network a visitor
would need about 13 later pages per first visit to come out ahead. Most
visits start from a search engine on one course page, so CSS stays
inlined. The edge cache shortens both round trips alike and does not
change the answer.
