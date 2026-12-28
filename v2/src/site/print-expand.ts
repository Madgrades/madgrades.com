/**
 * Prints the data a page keeps folded away: every `<details>` marked
 * `data-print-expand` (grade math, reports, the rest of a list) is opened on
 * `beforeprint` and put back as the reader left it on `afterprint`. The
 * print stylesheet shows their contents by itself where the browser knows
 * `::details-content`, also without JavaScript; this is for older browsers.
 */
export function expandForPrint(doc: Document): () => void {
  const changed: (() => void)[] = [];
  for (const element of doc.querySelectorAll<HTMLDetailsElement>(
    "details[data-print-expand]:not([open])",
  )) {
    element.open = true;
    changed.push(() => {
      element.open = false;
    });
  }
  return () => {
    for (const undo of changed) {
      undo();
    }
  };
}

/** Expands the page's data for each print and restores it afterwards. */
export function printExpand(win: Window): void {
  let restore: (() => void) | undefined;
  win.addEventListener("beforeprint", () => {
    restore ??= expandForPrint(win.document);
  });
  win.addEventListener("afterprint", () => {
    restore?.();
    restore = undefined;
  });
}
