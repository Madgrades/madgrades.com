// "Where to start"'s rules, written into the HTML beside it so a subject
// page without it is unchanged (docs/FEATURE-FLAGS.md). Every rule starts
// at .where-to-start.
export const whereToStartCss = [
  ".where-to-start{display:flex;flex-direction:column;gap:var(--space-3)}",
  ".where-to-start h2,.where-to-start h3{margin:0;font-family:var(--font-serif);color:var(--color-heading)}",
  ".where-to-start h3{margin-top:var(--space-2);font-size:var(--font-size-md)}",
  ".where-to-start .wts-line,.where-to-start .wts-empty{margin:0;color:var(--color-text-muted)}",
  ".where-to-start .wts-note{margin:0;font-size:var(--font-size-xs);color:var(--color-text-muted)}",
  ".where-to-start .wts-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(16rem,1fr));gap:var(--space-2)}",
].join("");
