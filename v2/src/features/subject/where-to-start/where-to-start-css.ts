// "Where to start"'s rules, written into the HTML beside it so a subject
// page without it is unchanged (docs/FEATURE-FLAGS.md). Every rule starts
// at .where-to-start.
export const whereToStartCss = [
  ".where-to-start{display:flex;flex-direction:column;gap:var(--space-3)}",
  // The section's gap spaces the header, as in other flex sections.
  ".where-to-start .section-header.wts-head{margin-bottom:0}",
  ".where-to-start h3{margin:var(--space-2) 0 0;font-family:var(--font-serif);font-size:var(--font-size-md);color:var(--color-heading)}",
  ".where-to-start .wts-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(16rem,1fr));gap:var(--space-2)}",
  ".where-to-start .wts-notice{margin:0;padding:var(--space-3) var(--space-4);font-size:var(--font-size-sm);color:var(--color-info-text);background:var(--color-info-bg);border:1px solid var(--color-info-border);border-radius:var(--radius-lg)}",
  ".where-to-start .wts-more summary{list-style:none;align-self:flex-start;width:fit-content}",
  ".where-to-start .wts-more summary::-webkit-details-marker{display:none}",
  ".where-to-start .wts-more[open] summary{display:none}",
].join("");
