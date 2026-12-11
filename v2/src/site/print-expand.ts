/**
 * Prints the data a page keeps folded away: every element marked
 * `data-print-expand` (a `<details>` with grade math or reports, or the
 * checkbox behind a "Show all" list) is opened on `beforeprint` and put back
 * as the reader left it on `afterprint`. A CSS rule can't open a
 * `<details>`, so this is the one mechanism for both kinds.
 */
export function expandForPrint(doc: Document): () => void {
  const changed: (() => void)[] = [];
  for (const element of doc.querySelectorAll("[data-print-expand]")) {
    if (element instanceof HTMLDetailsElement && !element.open) {
      element.open = true;
      changed.push(() => {
        element.open = false;
      });
    } else if (element instanceof HTMLInputElement && !element.checked) {
      element.checked = true;
      changed.push(() => {
        element.checked = false;
      });
    }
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
