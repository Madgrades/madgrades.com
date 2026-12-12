// The trend line's rules, minified into the page only where a trend renders
// (gpa-trend-caption.astro), like gpa-equation-css.ts: the course page's CSS
// is near its budget and every other visitor would pay for them.
const css = `
.gpa-trend-line {
  stroke: var(--color-text);
  stroke-width: 2.5;
  stroke-linecap: round;
  opacity: 0.75;
  vector-effect: non-scaling-stroke;
}
.gpa-trend-caption {
  margin: var(--space-3) 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
.gpa-trend-caption p {
  margin: 0 0 var(--space-1);
}
.gpa-trend-sup {
  line-height: 0;
}
.gpa-trend-footnote {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  min-height: 24px;
  margin: -6px -9px -6px -8px;
  color: inherit;
  text-decoration: none;
  border-radius: 999px;
}
.gpa-trend-footnote:hover {
  color: var(--color-link-accent);
}
@media (forced-colors: active) {
  .gpa-trend-line { stroke: CanvasText; }
}
`;

export const gpaTrendCss = css
  .replace(/\s+/g, " ")
  .replace(/ ?([{}:;,>]) ?/g, "$1")
  .replaceAll(";}", "}")
  .trim();
