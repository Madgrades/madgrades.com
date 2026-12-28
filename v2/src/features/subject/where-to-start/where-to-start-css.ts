// "Where to start"'s rules, written into the HTML beside it so a subject
// page without it is unchanged (docs/FEATURE-FLAGS.md). Every rule starts
// at .where-to-start.
export const whereToStartCss = [
  ".where-to-start{display:flex;flex-direction:column;gap:var(--space-3)}",
  ".where-to-start .wts-line{margin:0;font-size:var(--font-size-sm);color:var(--color-text-muted)}",
  ".where-to-start .wts-notice{margin:0;font-size:var(--font-size-xs);line-height:1.5;color:var(--color-text-muted)}",
].join("");
