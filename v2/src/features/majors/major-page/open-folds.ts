/**
 * Reopens the course lists a visitor had open when they come Back to a
 * major's page: browsers restore the scroll position but not `<details>`,
 * and the page isn't kept in the back-forward cache (`no-store`).
 */
const keyOf = (path: string) => `madgrades:open-folds:${path}`;

export function rememberOpenFolds(win: Window): void {
  const folds = [
    ...win.document.querySelectorAll<HTMLDetailsElement>(
      "[data-major-group] > details",
    ),
  ];
  const idOf = (fold: HTMLDetailsElement) => fold.parentElement?.id ?? "";
  const key = keyOf(win.location.pathname);
  try {
    const [entry] = win.performance.getEntriesByType("navigation");
    const type = entry?.type;
    if (type === "back_forward" || type === "reload") {
      const open = new Set(win.sessionStorage.getItem(key)?.split(" "));
      for (const fold of folds) {
        fold.open = open.has(idOf(fold));
      }
    }
  } catch {
    // Storage refused (a private window): the lists stay folded.
  }
  for (const fold of folds) {
    fold.addEventListener("toggle", () => {
      try {
        win.sessionStorage.setItem(
          key,
          folds
            .filter((f) => f.open)
            .map(idOf)
            .join(" "),
        );
      } catch {
        // As above.
      }
    });
  }
}
