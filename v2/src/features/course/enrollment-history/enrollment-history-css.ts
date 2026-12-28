// The enrollment history's rules, written into the HTML beside it, so only
// pages that show it pay for them and a page without it is unchanged
// (docs/FEATURE-FLAGS.md). Every rule starts at .enrollment-history. A
// term's dot (.eh-mark) is drawn as GPA by term's Dots view draws one.
import { minifyCss } from "../../../ui/inline-style/minify-css.ts";

export const enrollmentHistoryCss = minifyCss(`
.enrollment-history {
  padding-top: var(--space-4);
}
.enrollment-history .eh-chart {
  display: grid;
  grid-template-columns: 1.5rem 3rem 1fr;
  grid-template-rows: 160px 2rem;
  margin: 0;
  padding-right: 1.5rem;
  font-size: 0.857rem;
  color: var(--color-chart-axis);
}
.enrollment-history .eh-axis-title {
  grid-row: 1;
  grid-column: 1;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  text-align: center;
}
.enrollment-history .eh-y-ticks {
  position: relative;
  grid-row: 1;
  grid-column: 2;
  font-variant-numeric: tabular-nums;
}
.enrollment-history .eh-y-ticks span {
  position: absolute;
  right: var(--space-3);
  transform: translateY(-50%);
}
.enrollment-history .eh-plot {
  position: relative;
  grid-row: 1;
  grid-column: 3;
  min-width: 0;
}
.enrollment-history .eh-plot svg {
  display: block;
  width: 100%;
  height: 160px;
  overflow: visible;
}
.enrollment-history .eh-grid {
  stroke: var(--color-chart-grid);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}
.enrollment-history .eh-bar {
  fill: var(--color-chart-bar-compare);
  opacity: 0.88;
}
.enrollment-history .eh-bar.eh-so-far {
  opacity: 1;
  fill-opacity: 0.3;
  stroke: var(--color-chart-bar-compare);
  stroke-width: 1.5;
  stroke-dasharray: 3 2;
  vector-effect: non-scaling-stroke;
}
.enrollment-history .eh-dots-ticks,
.enrollment-history .eh-dots-layer,
.enrollment-history .eh-mark,
.enrollment-history [data-view="dots"] .eh-bars-ticks,
.enrollment-history [data-view="dots"] .eh-bars-layer {
  display: none;
}
.enrollment-history [data-view="dots"] .eh-dots-ticks {
  display: block;
}
.enrollment-history [data-view="dots"] .eh-dots-layer {
  display: inline;
}
.enrollment-history [data-view="dots"] .eh-mark {
  position: absolute;
  left: var(--at);
  display: block;
  width: 0.65rem;
  height: 0.65rem;
  border: 2px solid var(--color-bg);
  border-radius: 50%;
  background: var(--color-chart-bar-compare);
  transform: translate(-50%, -50%);
  transition: transform var(--duration-fast);
}
.enrollment-history [data-view="dots"] .eh-mark.eh-so-far {
  border: 1.5px dashed var(--color-chart-bar-compare);
  background: color-mix(in srgb, var(--color-chart-bar-compare) 30%, var(--color-surface));
}
.enrollment-history .eh-column:is(:hover, :focus) .eh-mark {
  transform: translate(-50%, -50%) scale(1.35);
}
.enrollment-history [data-view="dots"] .eh-swatch {
  width: 0.65rem;
  height: 0.65rem;
  border-radius: 50%;
}
.enrollment-history .eh-notes {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-align: center;
}
.enrollment-history .eh-notes p {
  margin: 0;
}
.enrollment-history .eh-key {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
}
.enrollment-history .eh-swatch {
  display: inline-block;
  width: 0.6rem;
  height: 0.8rem;
  border-radius: 1px;
  border: 1.5px dashed var(--color-chart-bar-compare);
  background: color-mix(in srgb, var(--color-chart-bar-compare) 30%, transparent);
}
.enrollment-history .eh-columns {
  position: absolute;
  inset: 0;
}
.enrollment-history .eh-column {
  position: absolute;
  top: 0;
  bottom: 0;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}
.enrollment-history .eh-tip {
  position: absolute;
  top: 0;
  z-index: 2;
  display: none;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-raised);
  color: var(--color-text);
  white-space: nowrap;
  pointer-events: none;
}
.enrollment-history .eh-start .eh-tip {
  left: calc(var(--at) + var(--space-3));
}
.enrollment-history .eh-end .eh-tip {
  right: calc(100% - var(--at) + var(--space-3));
}
.enrollment-history .eh-column:is(:hover, :focus) {
  background: color-mix(in srgb, var(--color-text) 8%, transparent);
}
.enrollment-history .eh-column:is(:hover, :focus) .eh-tip {
  display: flex;
}
.enrollment-history .eh-columns:hover .eh-column:not(:hover) {
  background: none;
}
.enrollment-history .eh-columns:hover .eh-column:not(:hover) .eh-tip {
  display: none;
}
.enrollment-history .eh-x-ticks {
  position: relative;
  grid-row: 2;
  grid-column: 3;
  container-type: inline-size;
}
.enrollment-history .eh-x-ticks span {
  position: absolute;
  top: 0.5rem;
  white-space: nowrap;
  transform: translateX(-50%);
}
.enrollment-history .eh-x-ticks .eh-first {
  transform: none;
}
.enrollment-history .eh-x-ticks .eh-last {
  transform: translateX(-100%);
}
.enrollment-history .eh-phone-only {
  display: none;
}
@media (max-width: 767px) {
  .enrollment-history .eh-chart {
    grid-template-columns: 2.75rem 1fr;
    grid-template-rows: 132px 2rem;
    padding-right: 0.75rem;
  }
  .enrollment-history .eh-axis-title {
    display: none;
  }
  .enrollment-history .eh-y-ticks {
    grid-column: 1;
  }
  .enrollment-history .eh-y-ticks span {
    right: var(--space-2);
  }
  .enrollment-history .eh-plot,
  .enrollment-history .eh-x-ticks {
    grid-column: 2;
  }
  .enrollment-history .eh-plot svg {
    height: 132px;
  }
}
/* By the plot's own width, which beside the filters is narrower on a tablet
   than on a phone: four term names need about 30rem, three 17rem (20rem in
   Spanish), and the first and last always fit. */
@container (max-width: 30rem) {
  .enrollment-history .eh-desktop-only {
    display: none;
  }
  .enrollment-history .eh-phone-only {
    display: inline;
  }
}
@container (max-width: 17rem) {
  .enrollment-history .eh-first ~ :not(.eh-last) {
    display: none;
  }
}
@container (max-width: 20rem) {
  .enrollment-history .eh-first:lang(es) ~ :not(.eh-last) {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .enrollment-history .eh-mark {
    transition: none;
  }
}
@media (forced-colors: active) {
  .enrollment-history .eh-bar,
  .enrollment-history .eh-mark {
    forced-color-adjust: none;
  }
}
`);
