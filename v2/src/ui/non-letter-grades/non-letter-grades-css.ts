// The non-letter grades breakdown's rules, written into the page beside it
// (non-letter-grades.astro), like course-tags-css.ts. As scoped styles they
// shipped in the CSS of every page with a grade chart, and the course
// page's CSS is at its size budget, though most visits never open the
// breakdown. A page has at most one breakdown. Selectors start at the
// component's root so they stay as specific as the scoped rules they
// replace.
export const nonLetterGradesCss = `
.non-letter-grades.non-letter-disclosure {
  margin-top: var(--space-3);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-align: center;
}

.non-letter-grades.non-letter-disclosure.align-start {
  margin-top: 0;
  text-align: left;
}

.non-letter-grades.align-start .disclosure-trigger {
  margin-left: calc(-1 * var(--space-3));
}

.non-letter-grades .disclosure-trigger {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 36px;
  padding: 0 var(--space-3);
  font-weight: 600;
  color: var(--color-text-muted);
  border-radius: 999px;
  list-style: none;
  cursor: pointer;
  user-select: none;
  transition:
    color var(--duration-fast),
    background-color var(--duration-fast),
    opacity var(--duration-fast);
}

.non-letter-grades .disclosure-trigger::-webkit-details-marker {
  display: none;
}

.non-letter-grades .disclosure-trigger:hover {
  color: var(--color-text);
  background: var(--color-tint);
}

.non-letter-grades .disclosure-trigger:active {
  opacity: 0.72;
}

.non-letter-grades .disclosure-chevron {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  transition: transform var(--duration-fast);
}

.non-letter-grades.non-letter-disclosure[open] .disclosure-chevron {
  transform: rotate(180deg);
}

.non-letter-grades .breakdown-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-width: 42rem;
  margin: var(--space-2) auto 0;
  padding: var(--space-3) var(--space-4);
  text-align: left;
  background: var(--color-tint);
  border-radius: var(--radius-md);
}

.non-letter-grades.align-start .breakdown-panel {
  margin-left: 0;
}

.non-letter-grades .breakdown-panel > div + div {
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-divider);
}

.non-letter-grades .breakdown-scope {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
  font-weight: 700;
  color: var(--color-text);
}

.non-letter-grades .scope-swatch {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: var(--color-chart-bar);
}

.non-letter-grades .scope-swatch.compare {
  background: var(--color-chart-bar-compare);
}

.non-letter-grades .breakdown-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11.5rem, 1fr));
  gap: var(--space-2) var(--space-4);
  margin: 0;
}

.non-letter-grades .breakdown-item {
  position: relative;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-1) 0;
  border-bottom: 1px solid var(--color-divider);
}

.non-letter-grades .breakdown-item dt, .non-letter-grades .row-label {
  display: flex;
  align-items: baseline;
  min-width: 0;
}

.non-letter-grades .breakdown-item dd {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin: 0;
  white-space: nowrap;
}

.non-letter-grades .breakdown-item dd strong, .non-letter-grades .row-value strong {
  font-weight: 700;
  color: var(--color-text);
}

.non-letter-grades .breakdown-item dd strong {
  font-weight: 600;
}

.non-letter-grades .share, .non-letter-grades .row-value .count {
  color: var(--color-text-muted);
}

.non-letter-grades .grade-term {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-2);
  max-width: 100%;
  min-width: 0;
  padding: 0 0 1px;
  font: inherit;
  text-align: left;
  color: inherit;
  background: none;
  border: 0;
  border-bottom: 1px dotted var(--color-text-faint);
  cursor: help;
}

.non-letter-grades .grade-term:hover, .non-letter-grades .grade-term:focus-visible, .non-letter-grades .grade-term[aria-expanded="true"] {
  border-bottom-color: var(--color-text-muted);
}

.non-letter-grades .grade-term:active {
  opacity: 0.72;
}

.non-letter-grades .grade-bubble {
  position: absolute;
  bottom: calc(100% + 0.45rem);
  left: 0;
  right: 0;
  z-index: 30;
  padding: 0.55rem 0.75rem;
  font-size: var(--font-size-xs);
  font-weight: 400;
  line-height: 1.4;
  white-space: normal;
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-raised);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--duration-fast);
}

.non-letter-grades .grade-term:not([data-dismissed]):hover + .grade-bubble, .non-letter-grades .grade-term:not([data-dismissed]):focus-visible + .grade-bubble, .non-letter-grades .grade-term[aria-expanded="true"] + .grade-bubble {
  opacity: 1;
}

.non-letter-grades .code {
  min-width: 1.75rem;
  flex-shrink: 0;
  text-align: center;
  font-weight: 700;
  color: var(--color-text);
}

.non-letter-grades .meaning {
  color: var(--color-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Expanded mode for courses or selections with only non-letter grades. */
.non-letter-grades.non-letter-expanded {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-2) 0;
}

.non-letter-grades .only-lead {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-align: center;
}

.non-letter-grades .bar-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.non-letter-grades .bar-row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(7.5rem, 11rem) minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--font-size-sm);
}

.non-letter-grades .bar-row .grade-bubble {
  max-width: 20rem;
}

.non-letter-grades .row-label {
  display: flex;
  align-items: baseline;
  min-width: 0;
}

.non-letter-grades .bar-row.top .code {
  color: var(--color-chart-hist-label-peak);
}

.non-letter-grades .bar-track {
  height: 1.125rem;
  background: var(--color-tint);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.non-letter-grades .bar-fill {
  display: block;
  /* A hairline, so a grade given a handful of times out of thousands
     still shows; every row listed has a count above 0. */
  min-width: 2px;
  height: 100%;
  background: var(--color-chart-hist-bar);
  border-radius: var(--radius-sm);
}

.non-letter-grades .bar-fill.top {
  background: var(--color-chart-hist-bar-peak);
}

.non-letter-grades .row-value {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: var(--space-2);
  min-width: 6.25rem;
  white-space: nowrap;
}

.non-letter-grades .bar-row.top .row-value strong {
  color: var(--color-chart-hist-label-peak);
}

.non-letter-grades .row-value .count {
  font-size: var(--font-size-xs);
}

@media (max-width: 767px) {
  .non-letter-grades .disclosure-trigger {
    min-height: 44px;
  }

  .non-letter-grades .breakdown-panel {
    padding: var(--space-2) var(--space-3);
  }

  .non-letter-grades .breakdown-list {
    grid-template-columns: minmax(0, 1fr);
  }

  .non-letter-grades .bar-row {
    grid-template-columns: minmax(6.25rem, 8.5rem) minmax(0, 1fr) auto;
    gap: var(--space-2);
    font-size: var(--font-size-xs);
  }

  .non-letter-grades .row-value {
    min-width: 5.25rem;
  }
}
`;
