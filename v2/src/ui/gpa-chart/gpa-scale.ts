/** A point of a line: its position across (0 to 1) and value, or a gap. */
export type LinePoint =
  { readonly kind: "value"; readonly value: number } | { readonly kind: "gap" };

/**
 * The GPA axis: from 2 (or lower, to fit a lower GPA, in steps of 0.5) to 4,
 * as today's chart shows it.
 */
export function gpaAxis(values: readonly number[]): {
  min: number;
  max: number;
  ticks: number[];
} {
  const lowest = Math.min(2, ...values);
  const min = Math.max(0, Math.floor(lowest * 2) / 2);
  const ticks: number[] = [];
  for (let tick = min; tick <= 4 + 1e-9; tick += 0.5) {
    ticks.push(Math.round(tick * 10) / 10);
  }
  return { min, max: 4, ticks };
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
