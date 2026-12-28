# madgrades.com architecture

How the system is put together. Written for an engineer who has not read
the code. Keep it current: a new top-level folder, layer or boundary is
added here in the same PR.

## Repo map

| Path | What it is |
| --- | --- |
| `v1/` | The classic site, at classic.madgrades.com: the React single-page app, built and deployed by `prod.yml` until #537 removes it |
| `v2/` | The site at madgrades.com: Astro, server-rendered on Node, reading api-v2 |
| `v2/src/pages/` | Routes: one file per URL, each loads data and renders a feature. Only routes: tests and logic live with the feature (convention test `src/route-files.test.ts`) |
| `v2/src/features/` | One folder per page area (home, search, course, explore, about, ai, flags): its loader and components |
| `v2/src/ui/` | Shared server components: layout, header, footer, charts, pagination, chips |
| `v2/src/ui/primitives/` | The framework-free part of ui that islands may import too: icon names and shapes, the overlay controller. Nothing in it imports other ui folders, so an island never copies a shared mechanism |
| `v2/src/islands/` | The only browser components (Preact): the search box, the subject and instructor pickers and the prerequisite checklist |
| `v2/src/api/` | The API client: `server/` (gRPC to api-v2, cache, visitor address) and `browser/` (suggestions from this site) |
| `v2/src/domain/` | Pure models and rules: grades, terms, the course view, paging, URL parameters |
| `v2/src/i18n/` | Lingui setup, the visitor's locale (cookie, then Accept-Language), number formats and term names, and the committed `.po` catalogs |
| `v2/src/site/` | Site-wide data and settings: header and footer data, uptime, cache headers, sponsorship, the look trial |
| `v2/src/theme/` | Tokens, global CSS, the trial "clean" look |
| `v2/e2e/` | Playwright journeys and the page screenshot spec |
| `v2/scripts/` | The bundle budget check and the Lighthouse run |
| `v2/integrations/` | Astro build integrations: `preload-pages` writes the server start file that loads every page before listening |
| `v2/proto/descriptor.binpb` | The api-v2 descriptor, built from the API repo's protos (`npm run proto:sync`) and committed; `buf generate` makes `src/gen/` from it |
| `docs/` | Architecture, decisions, design, testing, deployment, performance |

## System diagram

```mermaid
flowchart LR
  Browser -- "HTML (some English pages cached at the edge)" --> Site["v2 site (Astro on Node)"]
  Browser -- "GET /suggest/* JSON" --> Site
  Site -- "gRPC over HTTP/2, site key" --> API["api-v2"]
  API --> Data[("course data release (SQLite)")]
  Site -. "footer badge" .-> Uptime["UptimeRobot"]
```

## Layers

Imports point down only; `eslint.config.js` enforces it with
`no-restricted-imports`.

`pages -> features -> ui -> (site, islands) -> api -> i18n -> domain`

- `domain` imports nothing from the app. `api` converts wire messages into
  domain models and never imports UI. `islands` may use `api/browser` but
  never `api/server`.
- `islands` import nothing from `ui` but `ui/primitives`, framework-free
  modules (no Astro, no Preact) that both server components and islands
  use. `ui/primitives` imports only `domain`, `i18n`, `api/browser` and
  itself. The compare picker's sheet once drifted from the filters' because
  an island couldn't reach the shared one and copied it (#809).
- Pages are thin: read the URL, call a feature's loader with
  `apiForRequest`, render the feature inside `PageLayout`.

## Data model

The site stores nothing. Every page reads api-v2, which serves one
immutable course data release; the release's data version (`GetVersion`)
keys the response cache, so a new release replaces cached answers.

How sources, editions and releases keep their history, and which view the
API serves, is in [DATA-HISTORY.md](DATA-HISTORY.md).

### Page methods

Each page gets one page method on api-v2 that returns its view model:
everything the page renders, shaped as it renders it. The site awaits that
one call (plus the header's cached data) and renders; it does almost no data
processing, since Node has one thread for CPU work. api-v2 does any fan-out,
in parallel, and reads course-db's materialized views, so a page is a few
indexed reads.

- Page methods are internal to the site: api-v2 allows them only for the
  site key, they're versioned with the site, and their messages change with
  its pages. The resource methods (`GetCourse`, `ListCourses`, ...) stay the
  stable, AIP-compliant API for everyone else.
- Built: the course page, `CoursePageService.ShowCoursePage`, through
  `VisitorApi.coursePage`, the instructor page,
  `InstructorPageService.ShowInstructorPage`, through
  `VisitorApi.instructorPage`, the subject page,
  `SubjectPageService.ShowSubjectPage`, through `VisitorApi.subjectPage`,
  which also pages and sorts the subject's courses, explore,
  `ExplorePageService.ShowExplorePage`, through `VisitorApi.explorePage`,
  and search, `SearchPageService.ShowSearchPage`, through
  `VisitorApi.searchPage`.

## Representations

Each thing has one shape per layer and one conversion per boundary.

| Shape | Where | Converted by |
| --- | --- | --- |
| Protobuf messages (`src/gen/`) | gRPC from api-v2 | `src/api/wire/wire-conversion.ts` into domain models |
| Domain models (`Course`, `CourseGrades`, `Grades`, `Term`) | everywhere in the app | built once, at the API boundary |
| `CourseView` | the course page | shaped by api-v2's `ShowCoursePage`; `coursePageCourseFromWire` in `src/api/wire/wire-conversion.ts` |
| `ExploreView`, `SearchView` (`src/domain/listing/list-views.ts`) | explore and search | shaped by api-v2's `ShowExplorePage` and `ShowSearchPage`; `exploreViewFromWire` and `searchViewFromWire` |
| Suggestion JSON | `/suggest/{courses,instructors,subjects}` | domain models serialized by the route, read by `src/api/browser/browser-api.ts` |
| Content-hashed JSON files | `/subject-names/<hash>.json`, `/search-examples/<hash>.json` | written by `src/site/hashed-json.ts`, fetched by `src/api/browser/json-file.ts`, parsed by the search box (`lazy-data.ts`) |
| URL parameters | links and forms (same names as v1) | `src/domain/url/url-params.ts` and each feature's `*-query.ts` |
| Course and instructor URLs | every link to a course or instructor page, and their canonical URLs | `src/domain/url/entity-path.ts` |

## Shared mechanisms

The one module for each concern. Code that needs the concern goes through it.

| Concern | Module |
| --- | --- |
| API client (server) | `src/api/server/madgrades-api.ts` via `apiForRequest` in `site-api.ts` |
| API client (browser) | `src/api/browser/browser-api.ts`; raw `fetch` is banned elsewhere |
| Response cache | `src/api/server/response-cache.ts`, keyed by the data version |
| Visitor address and page for rate limits | `src/api/server/visitor-address.ts`; the page ID is made in `forVisitor` and sent by `siteHeaders` in `src/api/server/transport.ts` |
| Cache-Control | `src/site/cache-control.ts`, applied in `src/middleware.ts` |
| Security headers | `src/site/security-headers.ts`, applied in `src/middleware.ts` |
| Cross-site form posts refused (Origin must be SITE_ORIGIN's) | `src/site/same-origin-post.ts`, applied in `src/middleware.ts` |
| Feature settings per environment (`MADGRADES_ENV`): production refuses to start without them; `/readyz` reports each feature by name | `src/site/readiness/`, checked as `src/middleware.ts` loads |
| Translation and number formats | `src/i18n/i18n.ts` and `src/i18n/format.ts` |
| Locale per request | `src/i18n/locale.ts` (negotiation) and `withLocale` in `src/i18n/i18n.ts`, applied in `src/middleware.ts` |
| Language switcher | `src/ui/language-switcher/`, including the `/lang` endpoint (`language-switch-endpoint.ts`, re-exported by `src/pages/lang.ts`) |
| Errors shown to users | `src/pages/500.astro` and `404.astro`, copy in `src/site/not-found.messages.ts`; loaders return `not-found` instead of throwing; the API's rate limit (`src/api/server/rate-limit.ts`) is a 429 with `Retry-After`, set in `src/middleware.ts` |
| More page requests than the server can build | `src/site/overload/`: `page-limit.ts`, started by `dist/server/start.mjs`, answers the extra ones with the busy page (`src/pages/busy.astro`) as a 503; `busy-retry.ts` spaces its automatic tries |
| A page section whose API call fails | `src/site/optional-section.ts`: the page renders without it (a chart, the GPA trend, a baseline), logs the error and is marked `no-store`; the page's own data still 404s or 500s |
| Page frame, meta tags, theme | `src/ui/page-layout/page-layout.astro` |
| Printing: data folded into `<details data-print-expand>` prints open by CSS (`::details-content`), and by script on `beforeprint` in older browsers; a "Show all" checkbox hides rows only in `@media screen`; toggles and chevrons marked `data-print-hide` are hidden by the print stylesheet | the rules in `src/theme/global.css`; `src/site/print-expand.ts`, started by the page layout |
| Real-user timing (GA4 events) | `src/site/web-vitals.ts`, started by the page layout |
| Visitor action events (GA4) | `track` in `src/api/browser/analytics-events.ts`, the one list of event names and params, sent through the layout's `window.analyticsEvent`; plain links (sources, reports, language) are read by `src/site/analytics-clicks.ts`; the plan for reading them is docs/ANALYTICS.md |
| Footnote links: a dagger's footnote opens if folded and takes focus; Back puts focus back on the dagger | `src/site/footnote-links.ts`, started by the page layout; marks from `src/domain/share/footnote-mark.ts` |
| Loading a link on press (prerender) | `src/site/load-on-press.ts`, started by the page layout; scripts that must wait for a prerendered page to be shown check `document.prerendering` |
| GPA calculations shown to people: native MathML, a displayed fraction in footnotes and inline in sentences and rows | `gpaEquationHtml` in `src/domain/grades/gpa-equation.ts` (the domain, so the shortlist island shares it); its CSS, written into the HTML beside the equations, and its screen-reader message in `src/ui/gpa-equation/` |
| Charts | `src/ui/grade-chart/` and `src/ui/gpa-chart/` |
| A page's headline GPA row: the big GPA, then "24.3K grades · Fall 1996 to Spring 2026" (course, subject and instructor pages) | `src/ui/gpa-facts/gpa-facts.astro`, around `src/ui/gpa-value/` |
| "Show all N" under a long list (the instructor and subject course lists, the instructor timeline, the course page's instructor tiles, a requisites page's own requisites), without JavaScript and opened for print | `src/ui/show-all/show-all.astro`: the hidden checkbox and the pill around the list; each list hides its own rows past the first N with `.show-all-input:not(:checked) ~ ...`. Inside the checklist island it is a `<details>`, `src/islands/prerequisite-checklist/fold.tsx`, which opens when it hides a check |
| Breadcrumbs: every page's trail (Subjects / COMP SCI, Courses / COMP SCI 577 / Requisites), with the page's actions beside it, and its BreadcrumbList JSON-LD from the same trail | `src/ui/breadcrumb/breadcrumb.astro`, trail type and `breadcrumbData` in `src/site/machine-readable/structured-data.ts`; the trail holds the page's top margin, so pages that start with one set no top padding. `src/shared-components.test.ts` fails on a crumb or back-link drawn anywhere else |
| The top of an instructor or subject page: breadcrumb, share button, h1, facts row and fallback notice | `src/ui/entity-heading/entity-heading.astro` (the course page's `course-heading` adds Save and the listings of a cross-listed course) |
| Mini grade charts: the instructor tiles' and the prerequisites cards' | Geometry in `src/domain/grades/mini-grade-chart.ts` (`miniGradeChart`, and `miniGradeAxis` for what every chart shares), CSS in `src/ui/mini-grade-chart/`; tiles drawn as markup with the axis by reference (`src/features/course/course-instructors/instructor-tiles.ts`), cards by `src/islands/prerequisite-checklist/mini-grade-chart.tsx` |
| Filter changes: charts marked busy until the new page arrives, a change that can't load undone with a message, pickers re-synced on `pageshow` | `src/features/course/course-filters/filter-loading.ts`; charts it drives carry `data-filter-results`, pickers revert on their form's `reset` |
| Popups and Back: one overlay shell for every sheet and dialog, one history entry per open popup, one Back closes it, a choice made in it replaces that entry | The shell `src/ui/overlay-sheet/overlay-sheet.astro` (a bottom sheet on phones; inline or a centred card on wide screens), opened and closed by `src/ui/primitives/overlay/overlay-history.ts`, which islands drawn inside it use too (the compare picker). A popup that must draw its own frame (the What's new peel, which turns like a page from the header's corner) still opens, closes and takes its entry through `watchOverlay` and uses the shell's close button; `overlay-shell.test.ts` lists each one. `FilterSheet` wraps it; `filter-loading.ts` asks it (`overlayEntryOnTop`) before loading a choice. `overlay-shell.test.ts` fails on a dialog, modal or history entry made anywhere else; `e2e/back-contract.spec.ts` has each popup's row. Anchored menus (the timeframe and report menus) are a `<details data-overlay-menu>` wired by `src/ui/primitives/overlay/overlay-menu.ts`: a dropdown on wide screens, a bottom sheet with the shell's header (`overlay-menu-head.astro`) on phones, a plain disclosure without JavaScript, and the same one-entry contract through the controller. The header's phone search (the search box itself, full screen) draws its own frame through `watchOverlay`, like the peel; the header's phone menu is an overlay menu whose links panel sits outside its `<details>` (`watchOverlayMenu`'s `panel`). A page chosen in any popup (a link, a GET form, or the search box's Enter through `loadPage`) replaces its entry. |
| What's new: the changelog, the page corner's unseen dot and the one-time beta welcome | Entries in `src/site/whats-new/whats-new-entries.ts` (one file per new entry); seen state in `src/site/whats-new/whats-new-seen.ts` (localStorage, no cookies); the page in `src/features/whats-new/`, the corner in `src/ui/page-corner/` |
| "Use classic Madgrades": where pages offer it and its link to the matching page on classic.madgrades.com | `src/site/rollout.ts` and `src/site/beta-preview.ts`, rendered by `src/ui/beta-banner/`, the header menu and `src/ui/site-footer/` |
| Prerequisite ticks: what a student has taken, kept in this browser and shared across its tabs | `src/api/browser/prerequisite-ticks.ts` (localStorage key and parsing in `src/domain/prerequisites/ticks.ts`); the checklist island in `src/islands/prerequisite-checklist/`, the page in `src/features/prerequisites/` |
| A course's requisites in the Guide's own words, never rephrased, and their source line (course page and requisites page) | `guide-wording.astro` and `requisite-source.astro` in `src/features/prerequisites/requisite-copy/`; read from the API once, in `src/api/wire/requisites-wire.ts`, where only a printed "None" is none. What a later course still needs is decided in `src/domain/prerequisites/later-requirement.ts` |
| Feature flags: the registry, evaluation per request (`Astro.locals.flags`), the owner's signed cookie, the kill switch, private and noindex answers for flagged visitors, the footer's Labs count (`src/ui/site-footer/site-footer.astro`) and GA4's `flags` | `src/site/flags/` (applied in `src/middleware.ts`; `isLaunched` for what announces a feature); `/labs`, `/flags`, their forms and the "in Labs" answer to a shared link (`lab-off/`) in `src/features/flags/`; how to use it in [FEATURE-FLAGS.md](FEATURE-FLAGS.md) |
| Crawlers and AI assistants: robots.txt, llms.txt, sitemap, JSON-LD, markdown pages, canonical URLs | `src/site/machine-readable/`; each page's markdown in `src/features/<page>/<page>-markdown.ts` |
| Open Graph preview PNGs (`/og/courses/[code].png`, `/og/subjects/[code].png`, `/og/shortlist.png`) | `src/site/og/`; fonts copied to `dist/server/og-fonts/` by `integrations/copy-og-fonts.ts` |

## Identity and access

No accounts. The site calls api-v2 with its site key
(`authorization: Bearer`), `Origin` set to the site's origin, and
`X-Forwarded-For` set to the visitor's address, so the API's per-visitor
limits apply to people, not to the site, and `madgrades-page` set to one new
UUID per page render, so the API counts that visitor's pages rather than
calls. A call over the limit for 1 s is tried once more after that second
(`retryRateLimitedOnce` in `src/api/server/transport.ts`), so a brief burst
from a shared address waits rather than failing. When the API still says a
visitor is over the limit, the page answers 429 with the API's wait as
`Retry-After` and says to slow down. A request with the `madgrades_check`
cookie, one of our automated checks, forwards it as `madgrades-check` so the
API counts it apart from visitors (docs/TESTING.md). The key never reaches the
browser: islands ask this site's `/suggest/*` routes and content-hashed
JSON files.

## Constraints to know before changing things

- Parameter names and page titles match v1, so old links and search
  results keep working. Course and instructor pages live at
  `/courses/<code>/<title-label>` and `/instructors/<code>/<name-label>`
  (#229): only the code, course-db's permanent short code, is looked up;
  `/courses/<code>` alone is the canonical URL, and any other label 301s
  to the current one. `/courses/<v1 or v2 uuid>`, a retired code and
  `/instructors/<employee id>` answer 301 to the current URL, and a
  listing such as `/courses/psych-202` answers 302 to the course listed
  that way now. Links are made only by `src/domain/url/entity-path.ts`.
- A term without grades is never 0% or a 0.0 GPA (#133). Grades start in
  Fall 1996; instructors start in Fall 2006; summers and the current term
  have no grades.
- Pages without an island on screen ship no JavaScript but, with GA4 on,
  the timing library; budgets in [PERFORMANCE.md](PERFORMANCE.md) are
  checked in CI. Links load only when pressed, never on hover, focus or
  on screen (#199, #241).
- HTML is `private, max-age=300` and never stored at the edge, since the
  language is chosen per visitor at the same URL (#207). Theme and dark
  mode are still applied in the browser before first paint.
