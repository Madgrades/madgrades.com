// Compare mode's layout, written into the page only when two courses are
// compared, like course-tags-css.ts. As scoped Astro styles it shipped in
// every course page's CSS, which is at its size budget, though few visits
// compare. Selectors start at .course-comparison so they stay as specific
// as the scoped rules they replace.
import { minifyCss } from "../../../ui/inline-style/minify-css.ts";

export const courseComparisonCss = minifyCss(`
.course-comparison, .course-comparison .summary-card, .course-comparison .card-body, .course-comparison .filter-card {
  display: flex;
  flex-direction: column;
}

.course-comparison {
  gap: var(--space-5);
  padding-top: var(--space-5);
  padding-bottom: var(--space-7);
}

.course-comparison .compare-head, .course-comparison .compare-actions, .course-comparison .card-codes, .course-comparison .cc-facts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.course-comparison .compare-head {
  justify-content: space-between;
  gap: var(--space-3) var(--space-4);
}

.course-comparison .compare-head h1 {
  margin: 0;
  font-size: var(--font-size-xl);
  line-height: 1.2;
}

.course-comparison .compare-actions {
  gap: var(--space-2);
}

.course-comparison .action-btn, .course-comparison .remove-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 40px;
  padding: 0 var(--space-3);
  font: 600 var(--font-size-sm) / 1 var(--font-sans);
  color: var(--color-text);
  background: var(--color-tint);
  border: 0;
  border-radius: var(--radius-md);
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
}

.course-comparison .action-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.course-comparison .action-btn:hover, .course-comparison .remove-link:hover {
  background: var(--color-surface-hover);
}

.course-comparison .action-btn:active, .course-comparison .remove-link:active {
  opacity: 0.72;
}

.course-comparison .remove-link {
  color: var(--color-text-muted);
  background: transparent;
  border: 1px solid var(--color-border);
}

.course-comparison .remove-link:hover {
  color: var(--color-text);
}

.course-comparison .summary-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-4);
}

.course-comparison .summary-card {
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 3px solid var(--color-chart-bar);
}

.course-comparison .summary-card.compare {
  border-top-color: var(--color-chart-bar-compare);
}

.course-comparison .card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.course-comparison .card-codes {
  gap: var(--space-2);
  min-width: 0;
}

/* Only this page's swatches, not the charts' legend ones. :where keeps it
   below grade-chart's .swatch.compare, which colours and hatches the
   compared course's swatch. */
:where(.course-comparison .card-codes, .course-comparison .filter-card-head) > .swatch {
  display: inline-block;
  flex-shrink: 0;
  width: 1.25rem;
  height: 0.75rem;
  border-radius: var(--radius-sm);
  background: var(--color-chart-bar);
}

.course-comparison .listings-more, .course-comparison .listings-more-panel {
  align-items: center;
  gap: var(--space-1) var(--space-2);
}

.course-comparison .listings-more-toggle {
  font-size: var(--font-size-sm);
}

.course-comparison .cc-replace {
  flex-shrink: 0;
  min-height: 40px;
  padding: 0 var(--space-3);
  font-size: var(--font-size-xs);
}

.course-comparison .card-body {
  gap: var(--space-1);
  min-width: 0;
}

.course-comparison .course-title {
  margin: 0;
  font-size: var(--font-size-lg);
  line-height: 1.25;
}

.course-comparison .course-title a {
  color: inherit;
  text-decoration: none;
}

.course-comparison .course-title a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.course-comparison .cc-selection, .course-comparison .cc-meta, .course-comparison .cc-range {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.course-comparison .cc-facts {
  position: relative;
  align-items: baseline;
  gap: var(--space-2) var(--space-4);
  margin-top: auto;
}

.course-comparison .quick-pills {
  display: none;
}

.course-comparison .different-years {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0 0 var(--space-1);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.course-comparison .compare-sources {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.course-comparison .filter-columns {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-4);
}

.course-comparison .filter-card {
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--color-tint);
  border-radius: var(--radius-lg);
}

.course-comparison .filter-card-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.course-comparison .filter-card-head h2 {
  margin: 0;
  font-size: var(--font-size-md);
  line-height: 1.3;
}

@media (max-width: 767px) {
  .course-comparison {
    gap: var(--space-3);
    padding-top: var(--space-3);
  }

  .course-comparison .compare-head {
    align-items: flex-start;
    gap: var(--space-2);
  }

  .course-comparison .compare-head h1 {
    font-size: var(--font-size-lg);
  }

  .course-comparison .compare-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;
    gap: var(--space-2);
  }

  /* A label too long for half the row wraps inside its button instead
     of running into the edge ("Remove comparison" at 375px), with the
     icon at the start of its first line. */
  .course-comparison .action-btn, .course-comparison .remove-link {
    justify-content: center;
    min-height: 48px;
    padding: var(--space-1) var(--space-2);
    font-size: var(--font-size-xs);
    line-height: 1.25;
    white-space: normal;
  }

  .course-comparison .action-label {
    display: block;
    text-align: center;
  }

  .course-comparison .action-label svg {
    margin-inline-end: var(--space-1);
    vertical-align: -0.2em;
  }

  .course-comparison .summary-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
  }

  .course-comparison .summary-card {
    gap: var(--space-2);
    padding: var(--space-3);
    background: var(--color-tint);
    border-radius: var(--radius-md);
  }

  .course-comparison .summary-card .cc-replace {
    background: var(--color-surface);
  }

  .course-comparison .course-title {
    font-size: var(--font-size-md);
  }

  .course-comparison .cc-selection {
    font-size: var(--font-size-xs);
  }

  .course-comparison .quick-pills {
    display: flex;
    gap: var(--space-2);
    overflow-x: auto;
    scrollbar-width: none;
  }

  .course-comparison .quick-pill {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--space-1);
    min-height: 44px;
    padding: 0 var(--space-3);
    font: 700 var(--font-size-xs) / 1 var(--font-sans);
    color: var(--color-text);
    white-space: nowrap;
    background: var(--color-tint);
    border: 0;
    border-radius: var(--radius-pill);
    cursor: pointer;
  }

  .course-comparison .quick-pill:active {
    opacity: 0.72;
  }

  .course-comparison .quick-pill.active {
    color: var(--color-accent-text);
    background: var(--color-accent);
  }

  .course-comparison .pill-swatch {
    display: inline-block;
    flex-shrink: 0;
    width: 0.65rem;
    height: 0.65rem;
    border-radius: 999px;
    background: var(--color-chart-bar);
  }

  .course-comparison .pill-swatch.compare {
    background: var(--color-chart-bar-compare);
  }

  .course-comparison .quick-pill.active .pill-swatch {
    outline: 1.5px solid var(--color-accent-text);
  }

  .course-comparison .pill-label {
    max-width: 16rem;
    white-space: normal;
    line-height: 1.15;
    overflow-wrap: break-word;
    text-wrap: balance;
    padding-block: 0.25rem;
    text-align: start;
  }

  .course-comparison .filter-columns {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
  }

  .course-comparison .filter-card {
    padding: var(--space-3);
  }

  .course-comparison .gpa-chart .legend {
    margin-top: var(--space-4);
  }
}

@media (scripting: none) {
  .course-comparison .quick-pills {
    display: none;
  }
}

@media (max-width: 767px) and (scripting: enabled) {
  .course-comparison .filters-section {
    display: contents;
  }

  .course-comparison .filter-card {
    padding: 0;
    background: transparent;
    border-radius: 0;
  }

  .course-comparison .filter-columns {
    gap: var(--space-4);
  }

  .course-comparison .filter-card + .filter-card {
    padding-top: var(--space-4);
  }
}
`);
