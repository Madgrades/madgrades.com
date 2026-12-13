// Adds a stylesheet to the page once, from a script, for styles a page
// needs only after its script runs (an island's open states, a popup), so
// they stay out of the page's inline CSS budget (docs/PERFORMANCE.md).
export function injectStyle(key: string, css: string): void {
  const attribute = `data-style-${key}`;
  if (document.head.querySelector(`style[${attribute}]`) !== null) {
    return;
  }
  const style = document.createElement("style");
  style.setAttribute(attribute, "");
  style.textContent = css;
  document.head.append(style);
}
