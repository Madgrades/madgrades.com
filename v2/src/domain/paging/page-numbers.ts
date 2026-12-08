/** An item of a pagination bar: a page number, or a gap between numbers. */
export type PageItem =
  | { readonly kind: "page"; readonly page: number }
  | { readonly kind: "gap"; readonly key: string };

/**
 * The page numbers to show around the current page, as today's explore
 * table does: the first and last pages, one page on each side of the
 * current one, and gaps between. Pages 1 to 5 of 47 show `1 2 3 4 5 … 47`.
 */
export function pageItems(current: number, total: number): readonly PageItem[] {
  const pages = new Set<number>([1, total]);
  const near =
    current <= 3
      ? [1, 2, 3, 4, 5]
      : current >= total - 2
        ? [total - 4, total - 3, total - 2, total - 1, total]
        : [current - 1, current, current + 1];
  for (const page of near) {
    if (page >= 1 && page <= total) {
      pages.add(page);
    }
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const items: PageItem[] = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous > 1) {
      items.push({ kind: "gap", key: `gap-${previous}` });
    }
    items.push({ kind: "page", page });
  });
  return items;
}
