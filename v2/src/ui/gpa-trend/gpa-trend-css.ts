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
.gpa-trend-band, .gpa-trend-swatch {
  fill: var(--color-tint);
  background: var(--color-tint);
}
.gpa-trend-caption {
  margin: var(--space-3) 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
.gpa-trend-caption p {
  margin: 0 0 var(--space-1);
}
.gpa-trend-key {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.gpa-trend-swatch {
  display: inline-block;
  width: 1rem;
  height: 0.8rem;
  border: 1px solid var(--color-divider);
  border-radius: var(--radius-sm);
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
