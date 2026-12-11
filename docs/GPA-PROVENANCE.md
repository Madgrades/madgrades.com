# GPA provenance

Madgrades' promise is that every grade shows its sources. Any GPA, grade
percentage or grade count the site shows must:

1. be correct for exactly the filters in effect (instructor, terms,
   timeframe, compared course);
2. carry the † marker, linked to its calculation in a footnote below it
   on the same page that shows the same mark (rule of 2026-12-11, below);
3. have that calculation show the formula with its inputs, the per-term
   rows, the exact Registrar PDF page links, the CSV row links and a
   pre-filled report link;
4. print expanded.

Images cannot hold a working link, so an image's citation is a credit line
naming the range and the Registrar. List rows that open a page with full
Sources count that page as their citation (#597, below).

## List rows cite through the page they open (decided 2026-12-11, #597)

List rows carry no † of their own. They show grade counts, grade shares and
mini histograms, never a headline GPA, and each row links to its page, whose
headline GPA is cited through `ui/gpa-value` with full Sources. That page is
the row's citation. The course pickers' notes follow the same rule (#590):
native `<select>` text can't hold a link, so a note's citation is the cited
headline its pick opens. A † on every row would add clutter and pull
attention to numbers in lists, against the no-grade-hunting rule.

This covers subject and instructor directory rows (`ui/directory-row`),
search and home course rows (`ui/course-card`, `ui/course-cues`,
`ui/grade-spark`), search box suggestions, and a course page's instructor
tiles. `gpa-provenance.test.ts` lists them in `citedByPage`, not as gaps, and
fails if a list row there formats a GPA.

The shortlist's OG card keeps its "COMBINED GPA" figure as labelled: it is
an image, cited by its credit line like every OG card.

## Inventory

Audited 2026-12-11 against beta (site-v2 `c515538`, api-v2 `f055aed`,
course database `db-2026-12-11-6bac54c`). "Correct" means recomputed from the
course database's `mv_*_terms` tables over the terms the page names: 14
courses in 5 filter states each (plain, last 5 years, one semester, two
instructors, each instructor in the last 5 years), 7 instructors and 6
subjects (plain and last 5 years), and 2 semesters. The script is
`madgrades-verifier`'s live canaries plus a one-off recompute.

| Surface | Component | Number shown | Filters | † | Sources | Correct | Gap |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Course headline | `ui/gpa-value` in `features/course/course-heading` | Avg GPA, grade count | timeframe, instructor, semester | yes | yes | yes | |
| Course grade chart legend | `ui/grade-chart` | series GPA (filtered and cumulative) | as above | yes | yes, one block per series | yes | |
| Course grade chart bars | `ui/grade-chart` | share and count per grade | as above | via legend | formula inputs | yes | |
| Course GPA by term chart | `ui/gpa-chart` | GPA per term (tooltip, table) | instructor | table GPAs, to the term's citation row | each citation row: the GPA, its A to F counts, PDF page, CSV rows | yes | fixed in #592 |
| Course instructor picker | `features/course/course-filters` | GPA per instructor option | timeframe, semester | no | via the page the pick opens | yes (fixed in #590) | |
| Course semester picker | `features/course/course-filters` | GPA per semester option | instructor | no | via the page the pick opens | yes (fixed in #590) | |
| Course instructor tiles | `features/course/course-instructors` | most common grade and share (label) | all time | no | via the filtered page (#597) | yes | |
| Course compare mode | `ui/gpa-value` in `features/course/course-comparison` | each course's GPA | each course's instructor and semester | † and ‡, cards and legend, each to its course's footnote at the bottom of the page (#636) | yes, one block per course (#599) | yes | |
| Instructor headline | `ui/gpa-value` in `features/instructor/instructor-page` | Avg GPA, grade count | timeframe | yes | yes | yes (range label fixed in #606) | |
| Instructor GPA by term chart | none | v2's instructor page shows a course timeline, not a GPA by term chart | | n/a | | | |
| Subject headline | `ui/gpa-value` in `features/subject/subject-page` | Avg GPA, grade count | timeframe | yes | yes | yes | |
| Subject GPA by term chart | `ui/gpa-chart` | GPA per term (tooltip, table) | timeframe | table GPAs, to the term's citation row | each citation row: the GPA, its A to F counts, the term's Registrar report | yes | fixed in #592 |
| Semester page headline | `ui/gpa-value` in `features/terms/term-detail-page` | Avg GPA, grade count | one term | yes | yes | yes | |
| Shortlist columns and cards | `islands/shortlist-compare` | each course's GPA | timeframe | yes, †1, †2 and on, to its footnote at the bottom of the shortlist (#636) | the footnote's calculation, then the course page's `#sources` with the same range | yes | |
| Home, search results | `features/home`, `features/search` | none (rows show a histogram and "~N/yr") | | n/a | via the row's page (#597) | | |
| Subject and instructor directories | `ui/directory-row` | grade count per row | | no | via the row's page (#597) | yes | |
| Chart CSV download | `ui/chart-card` | the chart's table | page filters | n/a | source URLs per term, then chart, page and source rows | yes | fixed in #609 |
| Saved chart image | `ui/save-image` | legend GPA, shares, counts | page filters | n/a | credit names the page with its filters and the Registrar | yes | fixed in #611 |
| OG card | `site/og` | Avg GPA, grade count, shares | always all time | n/a | credit line with the range and the Registrar; shortlist card says "COMBINED GPA" | yes | fixed in #611 |
| Markdown pages | `features/*/*-markdown.ts` | Avg GPA, per-term and per-entity GPAs | all time | n/a | `## Sources`: formula, page `#sources`, each term's PDF and CSV | yes | fixed in #610 |
| What's new screenshots | `features/whats-new` | COMP SCI 577 3.11 | | in image | in image | yes (matches live) | |
| Cite this page | `domain/share/citation` | no number | | n/a | | | |
| Print | `theme/global.css` | everything above | | | Sources folded | | PR #586 |
| API (site's data) | api-v2 page RPCs | counts and term sources | | | `term_sources` with PDF pages and CSV lines | yes | |
| MCP tools | api-v2 `services/mcp` | GPAs in every answer | | n/a | `sources_url` on every page link (api.madgrades.com#264) | yes | api.madgrades.com#260 |

## Summary

- 25 surfaces; 14 show a GPA or grade-derived number to visitors. The
  unreachable explore table, the only list that printed a GPA per row, was
  deleted (#598).
- Correct: all values checked except the instructor range label (#591).
  The course pickers' notes (#590) now show the GPA the page shows once
  that option is picked, from the same grades as its headline.
- Cited to the standard: course, instructor, subject and semester headlines,
  course chart legends, shortlist.
- Missing or partial at the audit: GPA by term charts, course pickers, CSV
  downloads, saved images, OG cards, Markdown pages, MCP answers. CSV,
  images, OG cards, Markdown, the course pickers' values and the GPA by
  term charts (#592) are fixed.
- A GPA by term table's dagger links to its term's row in the chart's own
  citation list, not the page's Sources: Sources covers the timeframe,
  while the chart lists every term. The chart's tooltips repeat the table.
- A picker option is native `<select>` text and cannot hold a link, so,
  like a list row (#597), it counts the page its pick opens as its citation.
- No known gaps remain in the convention test.
- Instructor and subject Sources rows link each term's whole Registrar
  report, not exact pages: their GPAs sum many courses across many pages.

## Daggers are footnotes (owner, 2026-12-11)

A † is a footnote mark: every dagger links to a footnote on the same page,
below it, that starts with the same mark, names the GPA it explains and
shows its calculation and sources. Never a dagger that navigates to another
page. Two footnotes on one page get distinct marks: † and ‡, then †1, †2
and on; a GPA by term table uses §, to its term's row (#636, docs/DESIGN.md,
Footnotes).

Audit of 2026-12-11 (#636), before and after:

| Dagger | Before | After |
| --- | --- | --- |
| Course, instructor, subject, semester headline | † to `#sources`, below; summary "† Sources & calculation" | same, and the calculation's heading starts "†" |
| Filtered course headline and legend | † and † to `#sources-selection` and `#sources-cumulative`; headings without a mark | † (selection) and ‡ (whole course), each heading starts with its mark |
| GPA by term table GPAs | † to `#gpa-term-<code>`; row starts with the term | § to the same row, which starts "§" and the term |
| Compare cards and legend | † and † to `#sources-course-1` and `-2`, above the filters; headings without a mark | † and ‡, footnotes at the bottom of the page, each heading starts with its mark |
| Shortlist cards and columns | † to the course page's `#sources`, another page | †1, †2 and on to `#sources-<code>` footnotes at the bottom of the shortlist |

## Keeping it this way

- GPAs render through `ui/gpa-value`, which requires a sources target (#596):
  every headline, including the course page's and each compared course's.
- A convention test fails on GPA formatting outside the allowed modules,
  on a list row cited through its page that formats a GPA, and on a listed
  module that no longer exists.
- `e2e/gpa-provenance.spec.ts` checks each instructor, subject and
  semester page's † opens Sources and ends in the number shown.
- `e2e/footnotes.spec.ts` checks every dagger on course, filtered course,
  compare, instructor, subject, semester and shortlist pages: a same-page
  fragment, a target below it, the same mark there, and one footnote per
  mark. It clicks each compare and shortlist dagger to its footnote and
  back.
- `madgrades-verifier`'s live canaries check course, instructor, subject
  and semester pages against `course-db.sqlite`, including the † link.
