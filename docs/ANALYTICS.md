# Analytics: reading v2 and classic (v1)

v2 (madgrades.com) and v1 (classic.madgrades.com) send to the same GA4
property. This is the plan for reading them. No traffic or
revenue figures go in this repo.

## What each site sends

| | v1 (classic) | v2 (new) |
| --- | --- | --- |
| gtag.js loads | at once | 3 s after load (docs/DECISIONS.md); a page left sooner carries its hits to the next page |
| `page_view` per full page load | 1, the router's (2 before #632) | 1 |
| `page_view` per in-app page change | 1 (the router's) | every page is a full load |
| `view_search_results` | only when a visit lands on `/search?query=...`; a search typed in the box changes the route and sends none | every `/search?query=...` load; also `/subjects?q=` and `/instructors?q=` filters, which change the URL as you type |
| `experiment`, `variant` params and user properties | `v2_rollout`, `classic` on every event | `v2_rollout`, `new` on every event |
| `flags` param and user property | none | the visitor's own experiments that are on, such as `demo-flag,catalog-tags`, on every event; left out when none (docs/FEATURE-FLAGS.md). The user property keeps the first 36 characters |
| `experiment_exposure` | once per session (`experiment_id: v2_rollout`, `variant: classic`) | once per session on madgrades.com (`experiment_id: v2_rollout`, `variant: new`) |
| Action events | `beta_invite_view`, `beta_invite_click`, `beta_invite_dismiss` | the list below |
| Ad request | on load of `/search`; `ad_slot_view` (`ad_placement: sidebar`) at half visible | after the first scroll, or tap on the page outside its links and controls, when the slot comes near the screen; `ad_slot_view` at half visible, also only after that |
| AdSense ad unit | `9736279986` | the same `9736279986` on search; course pages have a text ad, in-feed unit `4956998845`, in the light theme only |

Enhanced measurement (on in the property: page changes from browser
history, site search on `q,s,search,query,keyword`, scrolls, outbound
clicks, file downloads, form interactions) applies to both. v2's search
and course filters are HTML forms, so v2 also sends `form_start` and
`form_submit`; v1 sends none. Source PDFs and CSVs also send
`file_download` beside `source_open`.

## v2 events

| Event | When | Params |
| --- | --- | --- |
| `search_submit` | the search box goes to results, or Enter opens a sure match | `search_box` (`hero`, `header`), `search_target` (`results`, `top_match`) |
| `suggestion_choose` | a suggestion is picked, by click or Enter | `search_box`, `suggestion_kind` (`course`, `subject`, `instructor`, `designation` for a list of courses from the catalog) |
| `course_filter_change` | a course page filter changes | `filter_name` (`instructor`, `term`, `timeframe`, `term_range`) |
| `compare_open` | the compare picker opens | `compare_mode` (`add`, `replace-first`, `replace-second`) |
| `shortlist_add`, `shortlist_remove` | a course goes in or out of the shortlist | none |
| `share_open` | the share drawer opens | none |
| `citation_copy` | a citation is copied | `citation_format` (`apa`, `bibtex`) |
| `source_open` | a source PDF or CSV link is clicked | `source_type` (`pdf`, `csv`) |
| `data_issue_report` | a data issue report link is clicked | `report_channel` (`email`, `github`) |
| `language_change` | a language is chosen | `chosen_language` (`en`, `es`, `zh-CN`) |
| `theme_change` | the theme is switched | `chosen_theme` (`system`, `light`, `dark`) |
| `ad_slot_view` | half the ad slot is on screen, once per page; since #1007 only after a first scroll, or tap outside links and controls, so counts from before it, and classic's, run higher | `ad_placement` (`sidebar`, `inline`, `instructors`) |

## Register in GA Admin

Event parameters and user properties are not in reports until they are
custom dimensions (Admin, Data display, Custom definitions, Create custom
dimension). First the user-scoped ones, which split Realtime ("Active
users by User property"):

| Dimension name | Scope | User property |
| --- | --- | --- |
| Experiment | User | `experiment` |
| Variant | User | `variant` |
| Experiments on | User | `flags` |

Then the event-scoped ones. GA does not allow the same name twice, so the
event ones are "Experiment (event)" and "Variant (event)":

| Dimension name | Scope | Event parameter |
| --- | --- | --- |
| Experiment (event) | Event | `experiment` |
| Variant (event) | Event | `variant` |
| Experiment ID | Event | `experiment_id` |
| Experiments on (event) | Event | `flags` |
| Search box | Event | `search_box` |
| Search target | Event | `search_target` |
| Suggestion kind | Event | `suggestion_kind` |
| Course filter | Event | `filter_name` |
| Compare mode | Event | `compare_mode` |
| Citation format | Event | `citation_format` |
| Source type | Event | `source_type` |
| Report channel | Event | `report_channel` |
| Chosen language | Event | `chosen_language` |
| Chosen theme | Event | `chosen_theme` |
| Ad placement | Event | `ad_placement` |

Custom dimensions only fill from the day they are created; register them
before reading anything. "Site version" and "Site version (event)" were
registered for `site_version`, which v2 sent from #618 to #633; they get no
new data and can be archived.

Key events (Admin, Data display, Events, mark as key event):
`suggestion_choose`, `search_submit`, `compare_open`, `shortlist_add` and
`source_open`. GA counts a session with a key event as engaged, and v1
sends none of these, so marking them raises v2's engagement rate on its
own. Read engagement across versions with the per-user metrics below, not
engagement rate.

## Which report answers each question

Compare by the **Variant** user dimension, with **Experiment** =
`v2_rollout`; it also works in Realtime. Hostname can't split them from
December 11, 2026 until madgrades.com reached 100% later that month, since it
served both. For that time also filter Hostname = `madgrades.com`: the old
beta sent `variant: new` too, from visitors who chose it. The rollout's own
results are in #957.

**Ad clicks and the ad's placement.**
- Reports, Monetization, Publisher ads: publisher ad impressions, clicks
  and total ad revenue, with a comparison on Variant.
- Both sites use ad unit `9736279986` on search, so the Ad unit dimension
  cannot split them. Course pages have their own unit, only on v2.
- Explore, Free form: rows Variant, values Views of `/search` (filter Page
  path = `/search`), `ad_slot_view` count, publisher ad clicks. Ad clicks
  per search page view and per `ad_slot_view` say whether fewer clicks come
  from fewer search pages (people going straight to courses) or from the
  ad itself.
- Explore, Funnel on v2: `search_submit` or `suggestion_choose`,
  broken down by `suggestion_kind` and `search_target`: the share of
  searches that never see the results page, so never the search ad, only
  the course page's.

**Engagement.**
- Reports, Engagement, Pages and screens, and Overview, compared by
  Variant: average engagement time per active user, engaged sessions per
  active user, views per active user.
- v1 counts each full page load twice. Its views per user are overstated
  by about one per session; compare views per session minus one for v1, or
  rely on engagement time, which the double view does not change. The same
  double view makes almost every v1 session "engaged" (two page views), so
  engagement rate is not comparable.
- Return visits: Explore, Cohort exploration, on a user segment per
  Variant, return criterion any event, weekly. Compare the two cohorts' week
  1 to week 4 retention.

**What people do on v2.** Events report, or Free form with the event and
its custom dimension (for example `suggestion_choose` by Suggestion kind).

## Selection bias

Since madgrades.com serves v2 to everyone, comparing it with classic is not
an A/B test: classic's visitors chose to go back to it, so they are
returning, engaged users by construction. Only the rollout's dates had
randomly assigned groups, and only among visitors who had not picked a
variant themselves (#957). For a change to v2, compare the same per-user
metrics before and after it, at the same point in the semester.
