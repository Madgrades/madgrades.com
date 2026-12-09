/** A point of a line: its position across (0 to 1) and value, or a gap. */
export type LinePoint =
  { readonly kind: "value"; readonly value: number } | { readonly kind: "gap" };

/**
 * The full 0 to 4 GPA axis so discrete semester bars start honestly at zero.
 */
export function gpaAxis(): {
  min: number;
  max: number;
  ticks: number[];
} {
  return { min: 0, max: 4, ticks: [0, 1, 2, 3, 4] };
}

/**
 * The line's runs: consecutive points with values, split at gaps, each
 * point placed at its index's share of the width. A run of one point is
 * drawn as a dot only.
 */
export function lineRuns(
  points: readonly LinePoint[],
): readonly (readonly { x: number; value: number }[])[] {
  const runs: { x: number; value: number }[][] = [];
  let current: { x: number; value: number }[] = [];
  points.forEach((point, index) => {
    if (point.kind === "gap") {
      if (current.length > 0) {
        runs.push(current);
      }
      current = [];
      return;
    }
    current.push({ x: xOf(index, points.length), value: point.value });
  });
  if (current.length > 0) {
    runs.push(current);
  }
  return runs;
}

/** Where the index-th of `count` points sits across, from 0 to 1. */
export function xOf(index: number, count: number): number {
  return count <= 1 ? 0.5 : index / (count - 1);
}
