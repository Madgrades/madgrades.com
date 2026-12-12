/**
 * How many items of a list to show before a "Show N more" button. A button
 * that would reveal only one item costs as much room as the item, so a list
 * one longer than the preview shows whole.
 */
export function previewCount(total: number, preview: number): number {
  return total <= preview + 1 ? total : preview;
}
