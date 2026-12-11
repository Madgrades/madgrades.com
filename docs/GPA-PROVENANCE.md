# GPA provenance

Madgrades' promise is that every grade shows its sources. Any GPA, grade
percentage or grade count the site shows must:

1. be correct for exactly the filters in effect (instructor, terms,
   timeframe, compared course);
2. carry the † marker, linked to its calculation;
3. have that calculation show the formula with its inputs, the per-term
   rows, the exact Registrar PDF page links, the CSV row links and a
   pre-filled report link;
4. print expanded.

Images cannot hold a working link, so an image's citation is a credit line
naming the range and the Registrar. List rows that open a page with full
Sources count that page as their citation (#597).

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
| Course headline | `features/course/course-heading` | Avg GPA, grade count | timeframe, instructor, semester | yes | yes | yes | |
| Course grade chart legend | `ui/grade-chart` | series GPA (filtered and cumulative) | as above | yes | yes, one block per series | yes | |
| Course grade chart bars | `ui/grade-chart` | share and count per grade | as above | via legend | formula inputs | yes | |
| Course GPA by term chart | `ui/gpa-chart` | GPA per term (tooltip, table) | instructor | no | term rows link PDF and CSV, no per-term formula | yes | #592 |
| Course instructor picker | `features/course/course-filters` | GPA per instructor option | ignores timeframe | no | no | **no** | #590 |
| Course semester picker | `features/course/course-filters` | GPA per semester option | ignores instructor | no | no | **no** | #590 |
| Course instructor tiles | `features/course/course-instructors` | most common grade and share (label) | all time | no | via the filtered page | yes | #597 |
| Course compare mode | `features/course/course-comparison` | each course's GPA | timeframe | no | no | yes | in progress elsewhere |
| Instructor headline | `features/instructor/instructor-page` | Avg GPA, grade count | timeframe | yes | yes | GPA yes, range label no | #591 |
| Instructor GPA by term chart | `ui/gpa-chart` | GPA per term | timeframe | no | term rows | yes | #592 |
| Subject headline | `features/subject/subject-page` | Avg GPA, grade count | timeframe | yes | yes | yes | |
| Subject GPA by term chart | `ui/gpa-chart` | GPA per term | timeframe | no | term rows | yes | #592 |
| Semester page headline | `features/terms/term-detail-page` | Avg GPA, grade count | one term | yes | yes | yes | |
| Shortlist columns and cards | `islands/shortlist-compare` | each course's GPA | timeframe | yes, to the course page's `#sources` with the same range | on the course page | yes | |
| Home, search results | `features/home`, `features/search` | none (rows show a histogram and "~N/yr") | | n/a | | | #597 |
| Subject and instructor directories | `ui/directory-row` | grade count per row | | no | via the row's page | yes | #597 |
| Explore table | `features/explore` | GPA per row | | no | no | unreachable | #598 |
| Chart CSV download | `ui/chart-card` | the chart's table | page filters | n/a | `Source` column has link text, no URLs, no scope | yes | #593 |
| Saved chart image | `ui/save-image` | legend GPA, shares, counts | page filters | n/a | bare `madgrades.com` credit | yes | #595 |
| OG card | `site/og` | Avg GPA, grade count, shares | always all time | n/a | none | yes, unlabelled scope | #595 |
| Markdown pages | `features/*/*-markdown.ts` | Avg GPA, per-term and per-entity GPAs | all time | n/a | page link only | yes; instructor range label as #591 | #594 |
| What's new screenshots | `features/whats-new` | COMP SCI 577 3.11 | | in image | in image | yes (matches live) | |
| Cite this page | `domain/share/citation` | no number | | n/a | | | |
| Print | `theme/global.css` | everything above | | | Sources folded | | PR #586 |
| API (site's data) | api-v2 page RPCs | counts and term sources | | | `term_sources` with PDF pages and CSV lines | yes | |
| MCP tools | api-v2 `services/mcp` | GPAs in every answer | | n/a | only `get_course_grades` has sources | yes | api.madgrades.com#260 |

## Summary

- 26 surfaces; 15 show a GPA or grade-derived number to visitors.
- Correct: all values checked except the two course pickers (#590) and the
  instructor range label (#591).
- Cited to the standard: course, instructor, subject and semester headlines,
  course chart legends, shortlist.
- Missing or partial: GPA by term charts, course pickers, CSV downloads,
  saved images, OG cards, Markdown pages, MCP answers.

## Keeping it this way

- GPAs render through `ui/gpa-value`, which requires a sources target (#596).
- A convention test fails on GPA formatting outside the allowed modules.
- `madgrades-verifier`'s live canaries parse each page's headline and
  Sources math.
