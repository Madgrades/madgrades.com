// The enrollment history's rules, written into the HTML beside it, so only
// pages that show it pay for them and a page without it is unchanged
// (docs/FEATURE-FLAGS.md). Every rule starts at .enrollment-history.
export const enrollmentHistoryCss = `
.enrollment-history {
  border-top: 1px solid var(--color-divider);
}
.enrollment-history > .eh-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 48px;
  padding: var(--space-3) 0;
  font: 600 var(--font-size-md) / 1.3 var(--font-serif);
  color: var(--color-heading);
  list-style: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.enrollment-history > .eh-toggle::-webkit-details-marker {
  display: none;
}
.enrollment-history > .eh-toggle:active {
  opacity: 0.7;
}
.enrollment-history .eh-hide,
.enrollment-history[open] .eh-show {
  display: none;
}
.enrollment-history[open] .eh-hide {
  display: inline;
}
.enrollment-history .eh-chevron {
  display: inline-flex;
  color: var(--color-text-muted);
  transition: transform var(--duration-fast);
}
.enrollment-history[open] .eh-chevron {
  transform: rotate(180deg);
}
.enrollment-history[open] > .eh-toggle {
  margin-bottom: var(--space-4);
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
.enrollment-history .eh-line {
  fill: none;
  stroke: var(--color-chart-bar-compare);
  stroke-width: 2;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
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
.enrollment-history .eh-column::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--at);
  border-left: 1px dashed var(--color-chart-axis);
  opacity: 0;
}
.enrollment-history .eh-dot {
  position: absolute;
  left: var(--at);
  width: 0.55rem;
  height: 0.55rem;
  border: 1.5px solid var(--color-surface);
  border-radius: 50%;
  background: var(--color-chart-bar-compare);
  transform: translate(-50%, -50%);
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
.enrollment-history .eh-column:is(:hover, :focus)::before {
  opacity: 1;
}
.enrollment-history .eh-column:is(:hover, :focus) .eh-tip {
  display: flex;
}
.enrollment-history .eh-column:is(:hover, :focus) .eh-dot {
  transform: translate(-50%, -50%) scale(1.35);
}
.enrollment-history .eh-columns:hover .eh-column:not(:hover)::before {
  opacity: 0;
}
.enrollment-history .eh-columns:hover .eh-column:not(:hover) .eh-tip {
  display: none;
}
.enrollment-history .eh-x-ticks {
  position: relative;
  grid-row: 2;
  grid-column: 3;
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
.enrollment-history .eh-source {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-align: center;
}
.enrollment-history .eh-source a {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: var(--color-border);
  text-underline-offset: 2px;
}
.enrollment-history .eh-source a:hover {
  color: var(--color-link-hover);
  text-decoration-color: currentColor;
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
  .enrollment-history .eh-desktop-only {
    display: none;
  }
  .enrollment-history .eh-phone-only {
    display: inline;
  }
}
@media (prefers-reduced-motion: reduce) {
  .enrollment-history .eh-chevron {
    transition: none;
  }
}
@media (forced-colors: active) {
  .enrollment-history .eh-dot {
    forced-color-adjust: none;
  }
}
`;
