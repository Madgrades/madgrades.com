// "Where to start"'s rules, written into the HTML beside it so a subject
// page without it is unchanged (docs/FEATURE-FLAGS.md). Every rule starts
// at .where-to-start.
export const whereToStartCss = [
  ".where-to-start{display:flex;flex-direction:column;gap:var(--space-3)}",
  ".where-to-start h2,.where-to-start h3{margin:0;font-family:var(--font-serif);color:var(--color-heading)}",
  ".where-to-start h3{margin-top:var(--space-2);font-size:var(--font-size-md)}",
  ".where-to-start .wts-line,.where-to-start .wts-empty{margin:0;color:var(--color-text-muted)}",
  ".where-to-start .wts-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(16rem,1fr));gap:var(--space-2)}",
  ".where-to-start .wts-fold{border-top:1px solid var(--color-divider);border-bottom:1px solid var(--color-divider)}",
  ".where-to-start .wts-fold summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;font-weight:600;color:var(--color-heading);list-style:none;cursor:pointer}",
  ".where-to-start .wts-fold summary::-webkit-details-marker{display:none}",
  ".where-to-start .wts-fold[open] summary svg{transform:rotate(180deg)}",
  ".where-to-start .wts-fold p{margin:0 0 var(--space-3);color:var(--color-text)}",
  ".where-to-start .wts-notice{margin:0;padding:var(--space-3) var(--space-4);font-size:var(--font-size-sm);color:var(--color-info-text);background:var(--color-info-bg);border:1px solid var(--color-info-border);border-radius:var(--radius-lg)}",
  ".where-to-start .wts-more summary{list-style:none;align-self:flex-start;width:fit-content}",
  ".where-to-start .wts-more summary::-webkit-details-marker{display:none}",
  ".where-to-start .wts-more[open] summary{display:none}",
].join("");
