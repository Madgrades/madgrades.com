// Arrow keys move between a chart's term columns, so a keyboard reaches
// every term's tip while only one column is in the tab order. GPA by term
// and students enrolled each term both use it.

const moves = (current: number, last: number): Record<string, number> => ({
  ArrowLeft: current - 1,
  ArrowRight: current + 1,
  Home: 0,
  End: last,
});

/** Moves focus between the `selector` columns inside `group` on arrow keys. */
export function moveBetweenTermColumns(group: Element, selector: string): void {
  group.addEventListener("keydown", (event) => {
    if (!(event instanceof KeyboardEvent)) {
      return;
    }
    const columns = [...group.querySelectorAll<HTMLElement>(selector)];
    const current = columns.findIndex((c) => c === document.activeElement);
    const next = columns[moves(current, columns.length - 1)[event.key] ?? -1];
    if (current === -1 || next === undefined) {
      return;
    }
    event.preventDefault();
    for (const column of columns) {
      column.tabIndex = column === next ? 0 : -1;
    }
    next.focus();
  });
}
