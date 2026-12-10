/** A point of a line: its position across (0 to 1) and value, or a gap. */
export type LinePoint =
  { readonly kind: "value"; readonly value: number } | { readonly kind: "gap" };

export interface GpaAxis {
  readonly min: number;
  readonly max: number;
  readonly ticks: readonly number[];
}

/**
 * The full 0 to 4 GPA axis so discrete semester bars start honestly at zero.
 */
export function gpaAxis(): GpaAxis {
  return { min: 0, max: 4, ticks: [0, 1, 2, 3, 4] };
}

/**
 * A zoomed GPA axis for discrete dot plots, snapped cleanly to 0.5 ticks
 * (or 1.0 ticks when the span exceeds 2.5) with at least a 1.0-point span
 * so real trends stand out without truncating bars.
 */
export function zoomedGpaAxis(
  values: readonly (number | undefined)[],
): GpaAxis {
  let dataMin = Infinity;
  let dataMax = -Infinity;
  for (const value of values) {
    if (value !== undefined && Number.isFinite(value)) {
      if (value < dataMin) dataMin = value;
      if (value > dataMax) dataMax = value;
    }
  }
  if (!Number.isFinite(dataMin) || !Number.isFinite(dataMax)) {
    return gpaAxis();
  }
  let min = Math.max(0, Math.min(4, Math.floor(dataMin * 2) / 2));
  let max = Math.max(0, Math.min(4, Math.ceil(dataMax * 2) / 2));
  while (max - min < 1 && (min > 0 || max < 4)) {
    if (max < 4) {
      max = Math.min(4, max + 0.5);
    }
    if (max - min < 1 && min > 0) {
      min = Math.max(0, min - 0.5);
    }
  }
  const step = max - min > 2.5 ? 1 : 0.5;
  if (step === 1) {
    min = Math.floor(min);
    max = Math.ceil(max);
  }
  const ticks: number[] = [];
  for (let tick = min; tick <= max + 1e-9; tick += step) {
    ticks.push(Math.round(tick * 10) / 10);
  }
  return { min, max, ticks };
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
