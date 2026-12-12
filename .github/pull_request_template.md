<!-- What changed and why (CONTRIBUTING.md). Fixes #N or Refs #N. -->

### Chart and statistics checklist

Tick every line if this PR adds or changes a chart, a number derived from
grades or enrollment, or a tag that states a fact from data; otherwise
delete this section. Rules: docs/DESIGN.md, "Charts and statistics" and
"Chart cards: the standard parts".

- [ ] Matches the closest existing chart or component (per-term values are dots or bars, never a connected line); any deviation is explained here
- [ ] Bars start at zero; a zoomed dot or line axis labels its range
- [ ] Says what is counted and out of what (students graded, enrolled, 10th day), in the axis, tip and caption
- [ ] Shows n beside every GPA or distribution and marks anything under 30 A to F grades
- [ ] Missing terms are gaps, never 0
- [ ] Sensible rounding; modelled numbers say "about"; no causal claims
- [ ] Compared series share one scale and time range, or say they don't
- [ ] Told apart by color plus shape or pattern; light, dark and high contrast checked
- [ ] No grade singled out for being the most common (mode): every A to F bar one colour, every label one weight and colour
- [ ] Fitted lines only under a rule in docs/DECISIONS.md
- [ ] Time range in the heading; sources through `SourceAttribution` with per-term citations to the archived PDF and page (no one-off source lines or raw GitHub links)
- [ ] Report a data issue, Table view and CSV download
- [ ] † footnote with MathML for any calculation shown
- [ ] Empty state, screen-reader table and screenshot baselines (light, dark, phone, desktop)
