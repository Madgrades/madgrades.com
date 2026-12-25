// The rules of a grade chart that compares two series, written into the page
// only when a chart does (grade-chart.astro), like course-tags-css.ts: the
// course page's CSS is at its budget and most visits compare nothing. A
// compared swatch's colours stay in the chart's own styles, which
// course-comparison.astro uses too.
import { minifyCss } from "../inline-style/minify-css.ts";

export const gradeChartPairedCss = minifyCss(`
.grade-chart.paired .chart {
  --label-space: 2.85rem;
}
/* A value over its bar: centred, just above it. The pair's labels take
   this shape on a phone. */
.grade-chart .bar-label, .grade-chart .col-pair-labels {
  position: absolute;
  left: 50%;
  z-index: 2;
  transform: translateX(-50%);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 0.25rem;
  line-height: 1.12;
  white-space: nowrap;
}
.grade-chart .col-pair-labels {
  display: none;
}
.grade-chart .bar-slot {
  position: relative;
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;
  min-width: 0;
}
.grade-chart .bar-label strong {
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--color-text);
}
.grade-chart .bar-label small {
  font-size: 0.64rem;
  font-weight: 400;
  color: var(--color-text-muted);
}
.grade-chart .bar-label.compare :is(strong, small) {
  color: var(--color-chart-bar-compare);
}
.grade-chart.paired .bar {
  width: 100%;
}
.grade-chart.paired .bar.primary {
  background: var(--color-chart-bar);
  opacity: var(--chart-opacity, 0.74);
}
.grade-chart.paired .bar.compare {
  background-color: var(--color-chart-bar-compare);
  background-image: repeating-linear-gradient(-45deg, transparent 0 4px, color-mix(in srgb, var(--color-bg) 42%, transparent) 4px 7px);
  opacity: var(--chart-opacity, 0.82);
}
.grade-chart.paired .grade {
  font-weight: 700;
}
.grade-chart .legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2) var(--space-5);
  margin: var(--space-3) 0 0;
  padding: 0;
  list-style: none;
  font-size: var(--font-size-sm);
  color: var(--color-text);
}
.grade-chart .legend li {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.grade-chart .legend-link {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: var(--color-text-muted);
  text-underline-offset: 2px;
}
.grade-chart .legend-link:hover {
  color: var(--color-link-hover);
  text-decoration-color: currentColor;
}
@media (max-width: 767px) {
  .grade-chart.paired .chart {
    --label-space: 2.35rem;
  }
  .grade-chart .bar-label {
    display: none;
  }
  .grade-chart .col-pair-labels {
    display: flex;
    padding-bottom: 0.2rem;
    font-size: 0.62rem;
  }
  .grade-chart .pair-pct {
    font-weight: 700;
    color: var(--color-text);
  }
  .grade-chart .pair-pct.compare {
    color: var(--color-chart-bar-compare);
  }
}
@media (forced-colors: active) {
  .grade-chart.paired .bar.compare, .grade-chart .swatch.compare {
    background-image: repeating-linear-gradient(-45deg, transparent 0 4px, Canvas 4px 7px);
  }
}
`);
