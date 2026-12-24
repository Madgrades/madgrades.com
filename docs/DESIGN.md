# madgrades.com design system

Principles, tokens, components and copy. Each principle ends with a rule a
reviewer can check.

## Redesign rules (owner, 2026-12-08)

Every v2 page follows these. The first one wins any conflict.

1. **Don't shock returning users.** Every existing flow still exists and
   works the same way. Things stay where people expect them: search at
   the top, filters on the course page, the chart as the centrepiece, the
   same tabs on explore. Same words for the same things, same URLs.
   Changes make things clearer, more helpful and more accessible; they
   don't reinvent. If a regular v1 user would have to hunt for something
   they used to find instantly, don't make the change.
2. **The main thing first, above the fold.** On a 375x812 phone and a
   1366x768 laptop, a page's main thing (a course's name, GPA and grade
   chart; search results) is visible without scrolling. Secondary content
   goes below. An e2e spec checks the box against the first viewport. On a
   course page nothing new goes between the title and the GPA or above the
   grade chart: new features, tags and their notes go below the chart, and
   the GPA and chart stay in the same place with Labs flags on or off.
3. **Filters on phones: chips plus a sheet.** A summary line or chips and a
   Filters button with a count badge, opening `FilterSheet`
   (`v2/src/ui/filter-sheet/`, a native `<dialog>` bottom sheet). Without
   JavaScript the filters stay a plain GET form.
4. **Rows: identity, not grades.** Course rows show identity chips and a
   mini histogram, no GPA number, so lists don't encourage grade hunting.
5. **Modern but restrained, and cohesive.** One section style (`ChartCard`:
   no box, a serif heading line with its actions on the right, the content
   on the page), one heading badge style (`StatBadge`), the
   site's `.button` for every button, one vertical rhythm from the spacing
   tokens, and the type scale tokens in charts too. A chart card never
   repeats the page title; the grade chart's axis stops just above its
   tallest bar.
6. **App-like, not an app.** Press feedback (`:active`) on everything
   tappable, 44px targets, no hover-only affordances, sheets that slide up
   (off under reduced motion), no layout shift. No install prompts, fake
   native chrome or bottom tab bar.
7. **Search everywhere.** A box in the header on desktop, an icon opening
   a full-screen search on phones.
8. **Every GPA says where it sits on UW-Madison's scale.** Beside the number,
   quietly and once per page, in the heading: "between B and AB", or
   "≈ AB" within 0.1 of a letter
   (A 4.0, AB 3.5, B 3.0, BC 2.5, C 2.0, D 1.0, F 0), with a help tip
   listing the scale. `GpaScale` (`v2/src/ui/gpa-scale/`) computes it with
   `gpaScalePlace`; the number keeps its size.
9. **Speed budgets hold.** LCP, CLS, TBT, CSS and island limits in
   [PERFORMANCE.md](PERFORMANCE.md); server-rendered, no new libraries.
   The two self-hosted fonts in Foundations are the only web fonts.
10. **Match what's already there** (owner, 2026-12-11). Before adding any
    UI, find the closest existing component or chart on the site and match
    it: the same chart type for the same kind of data, the same card, chip
    and type styles. Per-term values are dots like GPA by term; a chart
    card has the parts in "Chart cards: the standard parts". If you
    deviate, say why in the pull request.

## 1. Principles

The site is a reference tool people open from search results on a phone
between classes. Parity with today's site is the bar: every page, URL and
feature it has, faster.

1. **Rank, don't list.** Every row, card and header has one most important
   fact, shown biggest or on a fill. *So in practice:* no `" · "` joined
   facts in UI text.
2. **One atomic change per action.** Cached data on the first frame, or a
   skeleton then one fade in. *So in practice:* no default that is replaced
   a moment later.
3. **Few words, plain words.** *So in practice:* no paragraph under a title,
   no em-dash, button labels start with a verb, 1 to 4 words.
4. **Symbols at rest, words on tap.** *So in practice:* a persistent helper
   paragraph is a bug; make it a symbol with a label and a tap.
5. **Thumbs first.** *So in practice:* a screen's primary button is never
   only in the header on a phone.
6. **Native, not web.** 48px rows, press feedback everywhere, one Back closes
   one popup, animation is opacity and transform only.
7. **One mechanism per concern.** *So in practice:* a second component for
   an existing catalog row is rejected.
8. **Data honesty.** A term without grades is a gap, never 0% or 0.0 GPA;
   totals name their range ("Fall 1996 to Spring 2026"). *So in practice:*
   no chart or table renders `noGrades` as a number (Container API tests).
9. **HTML first.** A page works with JavaScript off; JavaScript only
   enhances. *So in practice:* every control is a link or a GET form, and
   islands exist only for typing-driven suggestions.

## 2. References

- Today's madgrades.com (v1, Semantic UI with the Madgrades red): the
  parity look. Reference screenshots of every page were taken before v2.
- The api.madgrades.com account pages
  (`api.madgrades.com/v2/templates/base.html`): the "clean" look on trial.
- [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
  for the search box and pickers.

## 3. Foundations

Tokens live in `v2/src/theme/tokens.css` (light on `:root`, dark on
`:root[data-theme="dark"]`). Two looks override them:
`v2/src/theme/clean.css` under `[data-look="clean"]`, in development only,
and `v2/src/theme/warm.css` under `[data-look="warm"]`, the Labs warm paper
theme, whose colors apply on screens only, so print and forced colors keep
their own. Components use tokens only.

### Visual language

The site reads like an almanac of the registrar's record: printed
reference, not a dashboard.

- Paper and ink. The page is plain paper (`--color-bg`, `#ffffff` light,
  `#000000` dark; `#f7f5f0` and `#14120f` in the warm paper theme) with
  near-black ink text. The header sits on the same paper with the Madgrades
  wordmark; the browser bar (`theme-color`) matches the page in each theme.
  What is cut out of the page, such as its folded corner or the ring around
  a chart's dot, is `--color-bg`; `--color-surface` is for what lies on it.
- Serif for names and numbers. Course, instructor and subject names,
  page titles, GPAs and big counts use `--font-serif` (Source Serif 4).
  Everything else, labels, controls and body text, uses `--font-sans`
  (Source Sans 3), the serif's sister family, so the two read as one
  voice. Code uses `--font-mono`. Number columns use `tabular-nums`.
  Sizes `--font-size-xs` to `--font-size-hero`.
- No boxes. Structure comes from type and space. Cards, charts and lists
  sit on the page without borders or shadows; a section is a serif heading
  and its content. A hairline (`--color-divider`) separates rows only
  where a list needs it.
- No divider lines between sections. Spacing and headings already
  separate them, and extra lines add clutter without meaning. The one
  exception is a single rule before appendix-style material at the end of
  a page, such as "† Sources & calculation", which marks where the
  reference notes start.
- Red is for data. Badger red (`--color-accent`, `#c5050c`) marks the
  thing that matters: the selected series, the GPA line, the selection,
  the hovered link, focus rings. Plain bars are a muted warm grey, links
  at rest are ink, and red is never decoration.
- Tonal fills, not outlines. Fields, buttons and the hovered row are one
  step off the page (`--color-tint`, `--color-surface-hover`), never a
  bordered box. A link to another page is underlined text, not a filled
  chip.
- Controls keep their cues (2026-12-24). A fill or an icon stays when it
  shows what can be pressed, what is chosen or what a control does. Only
  decoration goes:
  - what you pick or filter by on a page is filled: a course's semesters
    and instructor tiles, filter chips, directory letters, decades;
  - the chosen one is tinted and bold, or filled;
  - a switch between views (Dots, Bars, Table; Columns, Cards; System,
    Light, Dark) shows each view's icon;
  - turning on a Labs feature or saving a shared list is the filled red
    button.
- No decoration (2026-12-24). None of these, which make a page look
  generated:
  - spaced-out capitals for labels, or course codes in red: a code is
    muted text beside or under its name;
  - an accent bar down the side or across the top of a card, quote or
    list;
  - an icon beside a heading or a fact that says the same thing in words,
    or an icon on a tinted tile;
  - numbers in filled circles for steps: use a numbered list;
  - rounded chart bars.

  The home search box keeps its red focus ring.
- Color roles: background, surface, tint, text, text muted, text faint,
  accent, success, warning, danger, each in light and dark.
- Spacing and size: `--space-1` (0.25rem) to `--space-8` (4rem);
  `--container-width` 1127px as today.
- Radii `--radius-sm|md|lg`; shadows `--shadow-subtle|card|raised`;
  motion `--duration-fast`, turned off under reduced motion in
  `global.css`; no z-index scale beyond the header and dialogs.

## 4. Components

| Need | Component | Path |
| --- | --- | --- |
| Page frame, meta tags, theme script | `PageLayout` | `v2/src/ui/page-layout/` |
| Bar above the header with "Use classic Madgrades" | `BetaBanner` | `v2/src/ui/beta-banner/` |
| Header with logo, search, nav, theme toggle | `SiteHeader` | `v2/src/ui/site-header/` |
| Breadcrumb at the top of a page (owner, 2026-12-13: the subject page's look on every page): muted, underlined steps, a faint "/", the page itself in ink, actions beside it; labels are the header's section names | `Breadcrumb` | `v2/src/ui/breadcrumb/` |
| Section heading with optional subtitle, help tip and trailing action link; every section's heading, chart cards included (owner, 2026-12-12): left-aligned serif, one size, muted subtitle below | `SectionHeader` | `v2/src/ui/section-header/` |
| Footer with credit and badges | `SiteFooter` | `v2/src/ui/site-footer/` |
| Folded corner in the header's top right that peels back to the latest What's new entries (and the one-time beta welcome) | `PageCorner` | `v2/src/ui/page-corner/` |
| Grade distribution | `GradeChart` | `v2/src/ui/grade-chart/` |
| GPA over time | `GpaChart` | `v2/src/ui/gpa-chart/` |
| Pages of results | `Pagination` | `v2/src/ui/pagination/` |
| Text page hero (h1, subline, main action) and its cards | `ContentHero`, `ContentCard` | `v2/src/ui/content-page/` |
| Subject and number chip | `SubjectChip` | `v2/src/ui/subject-chip/` |
| Menu of links ("Explore ▾") | `DropdownMenu` | `v2/src/ui/dropdown-menu/` |
| Icons | `Icon` (inline SVG); islands use `islands/icon` with the shapes from `ui/primitives/icon` | `v2/src/ui/icon/` |
| Ad slot with reserved size (sidebar, or inline after results on phones) | `AdSlot` | `v2/src/ui/ad-slot/` |
| Removable chips for the filters a page shows (a FilterSheet's summary) | `FilterChips` | `v2/src/ui/filter-chips/` |
| Course search box (island) | `SearchBox` | `v2/src/islands/search-box/` |
| A chart in a card, with a corner action | `ChartCard` | `v2/src/ui/chart-card/` |
| Save a chart as a PNG (small icon button) | `SaveImage` | `v2/src/ui/save-image/` |
| A GPA's place on the letter scale | `GpaScale` | `v2/src/ui/gpa-scale/` |
| Question mark with an explanation | `HelpTip` | `v2/src/ui/help-tip/` |
| Key number in a heading (GPA, grade count) | `StatBadge` | `v2/src/ui/stat-badge/` |
| Every sheet and dialog: one header (title, 48px close), bottom sheet on phones (full height for pickers, `fit="content"` for short content such as sharing or a confirmation), inline or a centred card on wide screens | `OverlaySheet` | `v2/src/ui/overlay-sheet/` |
| Filters: inline, a bottom sheet on phones | `FilterSheet` (wraps `OverlaySheet`) | `v2/src/ui/filter-sheet/` |
| Menus anchored to a trigger: a dropdown on wide screens, a bottom sheet on phones | `<details data-overlay-menu>` with `OverlayMenuHead`, wired by `overlay-menu.ts` | `v2/src/ui/overlay-sheet/`, `v2/src/ui/primitives/overlay/` |
| Subject or instructor picker (island) | `EntitySelect` | `v2/src/islands/entity-select/` |
| Two to four mutually exclusive choices (Chart \| Table, a timeframe, theme): a tinted track of segments, the chosen one raised | `.segmented` and `.segment` | `v2/src/ui/primitives/segmented/` |
| One on/off setting (High contrast, a chart's "vs." baseline): a bordered pill, accent when on | `.toggle-pill` | `v2/src/ui/primitives/toggle-pill/` |
| Save a course to the shortlist: a tinted pill, accent once saved (course pages, search rows, a shared shortlist) | `ShortlistSave` on server pages; `.save-pill` for its look, which the shortlist island's bookmark shares | `v2/src/ui/shortlist-save/`, `v2/src/ui/primitives/save-pill/` |
| One of a row of short jumps (a directory's letters, the semesters page's decades): a tinted box | `.jump-link` | `v2/src/ui/primitives/jump-link/` |
| A row of links to filtered lists, such as a term's popular subjects: the subject's code in muted text and its name underlined, wrapping on wide screens and scrolling on phones | `SubjectLinkChips` (its look, `.chip-list` of `.chip-link`s, is in `ui/primitives/chip/`) | `v2/src/ui/subject-link-chips/` |

### Usage rules

- Buttons: one primary per screen and per sheet, at the bottom on phones.
  Destructive only as the confirm inside a dialog.
- Where a task happens: inline for one value; a bottom sheet for a focused
  task or any text entry; a centered dialog for a decision only, no fields;
  a full screen for a place with its own Back entry.
- Feedback: toast for news with no place on screen, one at a time; the
  control itself confirms in-place actions ("Copied"); a banner for a state
  that lasts; inline errors under the field.
- Rows: the whole row is the target.
- One shared component per UI pattern (breadcrumbs, close buttons, chips,
  section headers and the like). A second look for the same pattern is a
  bug even when it looks close: readers learn one pattern, and a fix in
  the shared component reaches every page. `npm run check` fails on copies
  (CLAUDE.md, UI rule 13); a new pattern gets its guard when its shared
  component lands.
- Labels wrap, never overlap or truncate: chart labels, chips and headings
  get room for two lines at 375px and in the longest translation.

## 5. Patterns

- Loading: none on the page; HTML arrives complete. Suggestions show a
  quiet loading row while a search runs.
- Empty: a short line ("No grades for this selection.", "No results
  found.") where the content would be.
- Error: the API being down renders the 500 page with the header search;
  a failed suggestion says search is unavailable. A missing course is the
  404 page.
- No sign-in: the site has no accounts.

### Page widths (owner, 2026-12-12)

- Two widths only, set by PageLayout's `width` prop; no page or feature
  sets a max-width on its page column. `src/ui/page-layout/page-width.test.ts`
  fails if one does.
- `width="wide"` (the default, `--container-width`): course, subject,
  instructor, the directories (subjects, instructors, majors, terms),
  search, compare, shortlist, a major, requisites.
- `width="reading"` (`--reading-width`, 42rem, about 70 characters):
  about, privacy, what's new, AI, Labs, flags, and pages like them.
- The column is always centred in the window and everything in it is
  left-aligned. Only the home hero, empty states and the 404 and 500
  messages may centre their content.

### Close, Clear and Reset (owner, 2026-12-12)
- An "x" icon button, from `ui/close-button`, appears in three places only:
  - a single field, labelled "Clear search" (size `field`: 14px glyph, 44px
    target);
  - a removable chip, labelled "Remove {name}" (size `chip`: 14px glyph in
    a 34px segment, so two filter pills share a phone row; the target
    reaches 44px tall);
  - a banner or sheet close, labelled "Close" (size `sheet`: 20px glyph,
    48px target).
- A group of filters clears with a "Clear (N)" text link at the right end
  of its header row, with no icon before it. `ui/clear-link` draws it, and
  draws "Reset" too.
- "Reset" only where the default is not empty, such as a timeframe; an empty
  state that resets the timeframe says "Reset filters".
- Chart term toggles are not filters and keep their own controls.

### Segmented controls and toggle pills

- Every segmented control uses `ui/primitives/segmented`: the track is
  `.segmented` with `data-segmented` (`e2e/segmented-controls.spec.ts`
  checks every one), and each choice is a `.segment` button or link. The
  chosen segment is the one with `aria-pressed="true"`,
  `aria-current="true"` or `aria-selected="true"`, so its state and its
  look are one thing.
- A control sets only its own layout (a grid for equal widths), size and
  type scale; colours and press feedback come from the shared file.
- One on/off setting is a `.toggle-pill` from `ui/primitives/toggle-pill`,
  on when `aria-pressed` or `aria-current` is true.

### Header (owner, 2026-12-12)

One header, `SiteHeader`, on every page, laid out the same way whatever
the page, scroll position, Labs flags or NEW bar.

- Phones (below 768px): the menu button is always first, on the left, at
  the same x on every page. Elsewhere the logo is centred and the search
  button is on the right, the most common mobile pattern (Material's top
  app bar, most news and university sites). On /search the box is the
  search, so the logo icon follows the menu and the box fills the rest of
  the one row, with no search button.
- A saved course adds a compact shortlist button (its count a badge on
  the bookmark) just before the search button. The logo stays centred:
  below 375px it drops its wordmark while that button shows.
- Tablets (768px to 1119px): the menu button, the logo, then the box.
- Desktop: the logo on the left, the search box, the links, the icons on
  the right.
- Labs flags show nothing in the header; the footer's Labs link counts
  them (owner, 2026-12-13). The NEW bar never moves these sideways; it
  only moves the header down.
- Guard: `e2e/header-layout.spec.ts` checks the order and x positions on
  every page kind at 320px, 375px, a tablet and desktop.

### Footnotes (owner, 2026-12-11)

A † is a footnote mark, and readers expect its footnote further down the
same page. So:

- Every dagger links to a footnote on the same page, below it: an in-page
  fragment (`FootnoteRef`, whose `href` is typed `#...`). A dagger never
  navigates to another page. A footnote may link to more sources elsewhere.
- The footnote starts with the same mark and names what it explains, such
  as "† GPA calculation (PSYCH 202: All instructors, Fall 1996 to Spring 2026)",
  then shows the calculation and its sources. Its mark carries
  `data-footnote-mark`.
- One mark, one footnote. Two footnotes on a page get † and ‡ (a compared
  pair, or a filtered GPA and the whole course's); more get †1, †2 and on
  (a shortlist). `footnoteMarks` in `v2/src/domain/share/footnote-mark.ts`
  hands them out. A GPA by term table's GPAs use §, and each links to its
  term's row, which starts "§" and the term.
- Clicking a dagger opens a folded footnote, scrolls to it and focuses it
  (the footnote has `data-footnote` and `tabindex="-1"`); Back returns to
  the dagger with focus on it. `v2/src/site/footnote-links.ts` does both.
- Guards: `e2e/footnotes.spec.ts` checks every dagger on each page kind
  (same-page fragment, target below, same mark, one footnote per mark) and
  clicks each on the compare page and the shortlist.

### Formulas (owner, 2026-12-11)

Every formula or calculation shown to people is typeset in one style:
native MathML from `gpaEquationHtml` (`v2/src/domain/grades/gpa-equation.ts`),
never numbers and operators in plain text.

- A footnote's full GPA sum is a displayed fraction (`"block"`); a row or
  a sentence uses the inline form, `(… ) / n = gpa` (`"inline"`).
- Each equation has a translated screen-reader label
  (`gpaEquation.aria`).
- A long sum wraps between its `count × weight +` groups on a phone; the
  page never scrolls sideways.
- Guard: `e2e/math-style.spec.ts` fails when a page kind's text, outside
  `<math>`, has a number beside ×, ÷ or =, a Σ, a `(…) / n` or a list of
  grade counts.

### Charts and statistics (owner, 2026-12-11)

Every chart and every number derived from grades or enrollment follows
these. Each rule names the check a reviewer makes. Background: Tufte, *The
Visual Display of Quantitative Information* (data-ink, lie factor);
Cleveland and McGill, "Graphical Perception" (1984: position on a common
scale reads best, area and angle worst); Few, *Show Me the Numbers*; the
ASA's statement on p-values (2016) and its *Ethical Guidelines for
Statistical Practice*.

1. **Discrete or continuous.** Per-term values are discrete: draw dots,
   not connecting lines. Lines only for continuous quantities such as a
   fitted trend. A value per term is a separate measurement, so it is a
   dot or a bar: GPA by term and students enrolled both offer Dots, Bars
   and Table, Dots first. A line joins points only when the quantity is
   continuous between them or the line is a fitted model. Fall and spring
   joined by a line read as a zigzag that never happened. A view toggle
   names what each view draws ("Dots", "Bars", "Table"), never just
   "Chart". *Check:* no `path`/`polyline` through per-term values
   (`gpa-chart.test.ts`, `enrollment-history.test.ts` and
   `e2e/enrollment-history.spec.ts` fail on one).
2. **Bars start at zero.** A bar's length is its value, so its axis starts
   at 0 (GPA bars on 0 to 4; percentages on 0 to the top tick). Dots and
   lines may zoom to the data, like GPA by term's Dots view on 2.5 to 4.0
   (at least 1.0 of the 0 to 4) or students enrolled's (at least a quarter
   of its bars' axis), but the axis labels its range with at least two
   ticks. *Check:* no bar
   on an axis that doesn't start at 0; a zoomed axis shows its ticks.
3. **Say what is counted, and out of what.** "Students graded" (A to F
   grades in the Registrar's grade reports), "students enrolled" (the
   Departmental Instructional Report's section counts) and "enrolled on
   the 10th day" (DAPIR) are different numbers; never call one by
   another's name. A percentage names its denominator: the grade chart's
   shares are of A to F grades, and grades outside A to F are not in it.
   *Check:* axis title, caption and tip each name the unit; two numbers
   with different definitions on one page say so.
4. **Small n is visible.** Every GPA or distribution shows how many grades
   it rests on, near it (the heading's "11.6K grades"; a term's count in
   its tip and table row). Grade points spread about 0.8 to 1.0 within a
   course (COMP SCI 300, PSYCH 202), so below 30 A to F grades a GPA's
   standard error is 0.15 or more, as big as the differences the chart
   invites people to read. A term, instructor or course under 30 is
   marked: a hollow or faded mark and "only N grades" in its tip. Never
   rank or highlight anything on a handful of grades. *Check:* the count
   is one glance away from every GPA.
5. **No false precision.** GPAs to two decimals, percentages to one
   decimal, big counts compact ("11.6K"). Anything modelled or
   approximate is rounded further and says "about" (trend ends to 0.05).
   No p-values, r or confidence language on data that isn't a sample
   (#683). *Check:* no third decimal; modelled numbers say "about".
6. **Missing is a gap, never zero.** A term with no grades or no count is
   empty space on its own slot, with "No grades" or "No count" in its tip
   and table row. The time axis keeps every term in range, so a gap looks
   like a gap. *Check:* Container API test renders a gap; no 0 or 0.0
   stands in for missing.
7. **Compare on one scale.** Two series share one axis and one time range
   (compare page, a course beside its instructor). Two charts meant to be
   read together line their terms up. When the things compared cover
   different years, say so beside the comparison. *Check:* no chart pair
   with silently different axes or ranges.
8. **Describe, don't explain.** The data is a census of grades, not an
   experiment. Say what changed and when; never why ("got easier", "because
   of the new instructor"). An instructor's GPA is not their effect on
   grades. *Check:* captions and copy have no causal verbs.
9. **No chart junk.** No dual axes, no truncated bars, no 3D, no pie or
   area for counts, no gradient fills that carry no data. *Check:* one
   value axis per chart.
10. **Color is never the only cue.** Series differ by color and by shape
    or pattern (compare: grey bars and red striped bars; grey circles and
    red diamonds), from the theme's chart tokens, readable with color
    blindness and in high contrast. Red marks data that matters, never one
    bar picked out without a label (#689). *Check:* each series is told
    apart in greyscale.
11. **A fitted line only when the fit rules pass.** A trend line is drawn
    only under `gpaTrendRule` (docs/DECISIONS.md, "Course GPA trend
    lines"): 8 or more terms of 30 or more A to F grades over 6 or more
    years, 100 or more grades at each end of the caption, weighted R² of
    0.65 or more, a change of 0.15 or more, ends on the 0 to 4 scale, and
    no one-break step fitting clearly better (BIC gap above 6, #717). A
    line must describe the data at both ends; a step change is not a
    straight line. Its caption reads the data, not the model's extremes.
    *Check:* a new model has a rule in DECISIONS.md with the share of
    courses it draws for.
12. **Source and time range on every chart.** The card's subtitle or
    heading names the range ("Fall 1996 to Spring 2026"); the footer cites
    the sources through `SourceAttribution` (below). *Check:* both present
    in the card.
13. **Never single out the most common grade (owner, 2026-12-12).** Never
    emphasise the most common grade (mode) in a distribution; it reads as
    the typical grade and conflicts with the average. On PSYCH 202 a dark
    A bar with a bold, underlined "25.6%" read as "most get an A" beside a
    2.90 average. Every A to F bar is one colour and every letter and
    value label one weight and colour, in the grade chart, the instructor
    tiles, the row sparks and the prerequisites cards alike. A selection
    the reader made (an instructor or semester drawn against the whole
    course) keeps its own colour and pattern: that is a selection, not the
    mode. Labels give every grade's share, never "most common". *Check:*
    no class, colour or weight on a bar or label chosen by its count.

### Chart cards: the standard parts (owner, 2026-12-11)

The course grade chart and GPA by term are the reference. Every chart or
statistic on the site, Labs included, has each part below or says in its
pull request why it can't.

| Part | How the grade charts do it |
| --- | --- |
| Card | `ChartCard`: serif heading, subtitle with the time range, actions on the right |
| Chart type | The same type as the closest existing chart for that kind of data (per-term values and counts: dots or bars with `dotsToggle`; distribution: `GradeChart`) |
| Table view | `tableToggle` (Bars, Table) or `dotsToggle` (Dots, Bars, Table) over a real `<table>` that is also the screen reader's view |
| CSV | `downloadName` on `ChartCard`, built from the same table (`table-csv.ts`) |
| Saved image | `SaveImage` where people share the chart (grade chart, GPA by term) |
| Citations | `SourceAttribution` in the footer: "Source: ..." and "N semester reports", unfolding to one row per term that links the archived PDF at its page and the CSV rows (`term-citations.ts`, #682). One term links straight to its page. No one-off source sentences or raw GitHub links |
| Report a data issue | The `report` prop of `SourceAttribution` (`DataIssueContext`), and per-row report links in the table (`reportable`) |
| Calculation | A † beside a derived number links to its footnote below (Footnotes), whose formula is MathML (Formulas); "Sources & calculation" holds the full working |
| Methodology | `methodologyHref` to /about#methodology where a number needs its method explained |
| Empty and gaps | "No grades for this selection." in place of the chart; missing terms as gaps (rule 6 above) |
| Small n | The count beside every GPA or distribution, and the under-30 mark (rule 4 above) |
| Accessibility | `role="img"` with a summary label, keyboard-movable term columns with tips, the hidden table, color plus shape, and a screenshot baseline light and dark at phone and desktop |

A Labs feature that is not a chart, such as a tag or a list, still cites
its source with its edition and page through the same citation and report
parts.

## 6. Copy voice

- Plain words that say what a control does. Sentence case.
- Never "tap": many readers use a mouse, a keyboard or a screen reader.
  Name the action instead ("Show all terms", "Select a semester").
- No em-dashes; use a period or a colon.
- Numbers and names over adjectives.
- Keep the school name "UW-Madison" untranslated in localized catalogs (such as `zh-CN`).
- Errors say what happened and what to do.

### Designing new features for students (owner, 2026-12-11)

Readers are UW-Madison students, usually on a phone, and many land on a
page from a search without knowing how Madgrades works inside. A label
that only makes sense with our context is our fault, not the reader's.
Every new feature, and every change to copy or layout, follows these:

1. **Picture first, words second.** Build from the site's components
   (course and instructor cards with mini grade bars, chips, chart
   cards). If a section needs a paragraph to explain itself, redesign it.
2. **No status labels when things are fine.** Say something only when
   the student needs to act or be careful, in a plain sentence: "We
   couldn't fully understand this requirement, so we can't check it for
   you", not "Partly read".
3. **Details behind "Show...".** Exact source wording, method notes and
   change history start collapsed.
4. **Disclaimers are explicit and visible,** once per place they matter,
   not repeated under every block.
5. **Every label passes the new-visitor test:** someone landing on this
   page for the first time can read every label at a glance, without a
   tooltip.
6. **Extras never crowd out grades.** New features sit below the grade
   content, or behind a flag or Labs, until they earn their place.

Writing rules:

- No internal terms. Retired: cumulative, non-letter, term source,
  variant, parse, edition, provenance, "Read in full". Write "whole
  course", "grades outside A to F", "60 semester reports".
- Say what a number counts. "~810 students graded/yr" says whose count it
  is; "~810/yr" alone doesn't. A rate in a sentence or caption is in
  words ("about 1,200 students a year") and a change over time gives its
  endpoint years, not a rate per decade.
- Common shorthand is fine where space is tight (buttons, chips, chart
  labels, card stats): "vs.", "~", "/yr", "yrs", "Avg", "%", "#". Spell
  things out in sentences and captions. "vs. MATH" is fine when it is
  clear it compares against all MATH courses: "vs. MATH average".
- A status is a sentence with its subject and verb: "Not offered since
  Fall 2018", not "Not offered recently · last Fall 2018".
- A † always has its footnote below (see Footnotes), and the footnote's
  heading says what it explains ("GPA calculation").
- Explain an unavoidable term once, nearby or linked: GPA's letter scale
  sits in the GPA help tip; "Degree Audit (DARS)" says what it is the
  first time it appears.
- Use UW-Madison's own terms, not invented ones. Students meet the Guide,
  DARS, Course Search & Enroll and "requisites" elsewhere, so the site
  uses those words, checked against the archived catalog, with a plain
  one-line gloss the first time. Where UW-Madison has no term, describe
  the thing literally, without metaphors ("unlocks", "leads to").
- No internal jargon: names we use in code or planning (such as "the
  order" for a suggested plan) never reach the page.
- Disclaimers say exactly what to do: "Not official, and may be wrong or
  out of date. Check X and confirm with Y", never a soft line such as
  "your audit decides".
- Sentence case for labels and buttons; title case only for page titles
  kept for v1 parity.
- Sentence case for every heading and chart title too (owner,
  2026-12-12): "Privacy policy", "GPA by term". Proper nouns, course codes
  and acronyms keep their capitals. `src/i18n/heading-case.test.ts` checks
  every message whose key ends in Title or Heading.
- Short beats complete; one line under a title. No stacked noun phrases
  ("offering cadence data notes"), vague hedges or filler ("robust",
  "seamless", "leverage").
- Check the longest translation at a phone width (375px): labels may
  wrap to two lines, never truncate.
- The school is always "UW-Madison" or "UW-Madison's", never "UW" or
  "UW's" on its own: other UW campuses exist, and readers from search
  results may not know which one we mean (owner, 2026-12-13). Names that
  contain UW, such as the student project "UW Course Map", stay as they
  are. Guard: `src/i18n/university-name.test.ts`.
- UW-Madison's course catalog. Students don't recognize "the Guide",
  UW-Madison's name for its catalog (guide.wisc.edu). The first mention on
  a page says "UW-Madison's course catalog (the Guide)"; later mentions
  say "the catalog". Never "the Guide" on its own. Spanish: "el catálogo
  de cursos de UW-Madison (la Guía)", then "el catálogo". Chinese:
  "威斯康星大学麦迪逊分校课程目录（Guide）", then "课程目录".
- A source link says what the reader finds there, then the source: "This
  course's listing: 2026–27 course catalog, page 3100"; "What these tags
  mean: 2026–27 course catalog, pages 4–6". Page ranges use an en dash
  ("pages 4–6"). No "From UW's ..." lead-in (owner, 2026-12-13). Such
  links stand alone, with no "Source:" before them, so no line has two
  colons; "Source:" stays only before bare source names such as the grade
  reports.

Before and after, from the 2026-12-11 copy audit (#695):

| Before | After |
| --- | --- |
| Cumulative (chart title) | All semesters, all instructors |
| Whole course (grade chart title, owner 2026-12-12) | All semesters, all instructors; Fall 2025, all instructors; All semesters, Chelsea Andrews |
| Whole course (legend, GPA by term, tables, sources; owner 2026-12-12) | The series it stands against: "All instructors" beside an instructor, "All semesters" beside a semester, "All semesters, all instructors" beside both; GPA by term, Chelsea Andrews |
| B to AB (beside the GPA) | between B and AB |
| vs. COMP SCI | vs. COMP SCI average |
| ~810 students/yr | ~810 students graded/yr |
| 181 non-letter grades | 181 grades outside A to F |
| 60 term sources | 60 semester reports |
| Weighted GPA (footnote heading) | GPA calculation |
| Not offered recently · last Fall 2018 | Not offered since Fall 2018 |
| Comparison Mode | Comparing courses |
| Rose from about 2.7 to 3.2 (1996–2026; campus rose about 0.3) | Average GPA went from about 2.7 (1996 to 2000) to about 3.2 (2022 to 2026). |
| Read in full, Reads as met (prerequisites design) | nothing when fine; a sentence when the student must check something |

Guard: `src/i18n/catalog.test.ts` fails when an English message uses a
retired internal term. Messages still in the owner's own words are listed
there until the owner rewords them.

### Glossary

One word per meaning, on every screen and in every language.

| Meaning | Say | Not |
| --- | --- | --- |
| A term (Fall 2024) | semester in pickers, term in data | session |
| A to F grades given | grades | students |
| Average GPA | GPA, average GPA (Avg GPA where space is tight) | grade point |
| S, U, CR, N, P, I, NW, NR | grades outside A to F | non-letter grades, non-GPA marks |
| Every semester we have | all semesters (a course's grade chart title and legend), all courses (instructor, subject), all time (timeframe) | cumulative |
| Every instructor of a course | all instructors (grade chart title, legend, GPA by term, sources, instructor picker) | whole course |

### Translations

Lingui 6. Messages are descriptors with explicit IDs in `*.messages.ts`
beside each component; `npm run messages` extracts them into
`v2/src/i18n/locales/{en,zh-CN,pseudo}/messages.po` (committed) and
`npm run prepare` compiles them. `?lang=pseudo` in development shows the
pseudo-locale.

Languages: English and Simplified Chinese (`zh-CN`). The `zh-CN` catalog
was machine-translated by Claude and needs review by a native speaker; its
header says so. Course titles, subjects and instructor names come from data
and stay in English; term names go through `termName` (2025年秋季). The
switcher names each language in its own language (English, 简体中文). Chinese
text uses CJK system fonts listed after the Latin web fonts in
`--font-sans` and `--font-serif`; the web fonts carry Latin glyphs only.

- One message per full sentence with named placeholders. Never join
  translated pieces or add an "s" in code.
- Plurals and selects inside the message.
- A translator note on anything short or ambiguous.
- Leave room: other languages run about 30% longer.
- A pseudo-locale in dev builds shows untranslated text.
- Sorting and matching names use a collator, not `<`.

## 7. Enforcement

| Rule | Guard |
| --- | --- |
| Press feedback on every tappable | `.button:active` and link hover styles in `global.css`; reviewed |
| No color literals | review; literals live only in `v2/src/theme/` |
| Back lands where expected | back-contract e2e spec |
| Every † links to its footnote below, with the same mark | `e2e/footnotes.spec.ts` |
| Every calculation is typeset as MathML | `e2e/math-style.spec.ts` |
| Charts and statistics rules; chart card parts | the pull request checklist (`.github/pull_request_template.md`); reviewed |
| Every island has stories; every server component a Container API test or page screenshot | `*.stories.tsx` beside each island; `e2e/screenshots.spec.ts` |
| Light and dark look right | screenshot tests |
| Every string translated | i18n lint and catalog test |

## 8. For agents doing design work

Before adding any UI:

1. Find the closest existing component or chart on the site (section 4)
   and match it; if it almost fits, extend it. Say why in the pull
   request if you deviate.
2. Name the one most important fact on the screen or row; rank the rest.
3. Tokens only (section 3).
4. One primary button, at the bottom on phones, verb-first label.
5. Pick inline, sheet, dialog or screen by the rules in section 4.
6. Every tappable thing: press class, 48px target, label if icon-only.
7. Loading: cached instantly, or skeleton then one fade. No replaced
   defaults.
8. Copy: one short line max, no em-dashes, errors from the error-copy
   module, every string through i18n.
9. Animate only opacity and transform; check reduced motion.
10. A chart or statistic: follow "Charts and statistics" and "Chart cards:
    the standard parts" in section 5, and tick the pull request checklist.
11. Add the back-contract row, run the guards, screenshot light and dark at
    a phone viewport, and check desktop at 1440px and about 2000px. A new
    or changed component gets its stories and baselines.
