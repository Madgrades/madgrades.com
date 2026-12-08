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

/**
 * An SVG path through the points as a monotone cubic curve, the smoothing
 * v1's chart used (d3's curveMonotoneX, Fritsch and Carlson): it never
 * overshoots between points, so a smoothed GPA never looks higher or lower
 * than any term's. Points are in drawing units, ordered by x.
 */
export function monotonePath(
  points: readonly { readonly x: number; readonly y: number }[],
): string {
  const [first, second] = points;
  if (first === undefined) {
    return "";
  }
  if (second === undefined || points.length === 2) {
    return points
      .map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`)
      .join(" ");
  }
  const secant = (i: number) => {
    const a = points[i];
    const b = points[i + 1];
    return a && b ? (b.y - a.y) / (b.x - a.x) : 0;
  };
  // Inner tangents: zero at a peak or valley, else a weighted mean capped
  // so the curve can't overshoot.
  const tangents = points.map((p, i) => {
    const before = points[i - 1];
    const after = points[i + 1];
    if (before === undefined || after === undefined) {
      return 0;
    }
    const h0 = p.x - before.x;
    const h1 = after.x - p.x;
    const s0 = secant(i - 1);
    const s1 = secant(i);
    const mean = (s0 * h1 + s1 * h0) / (h0 + h1);
    return (
      (Math.sign(s0) + Math.sign(s1)) *
      Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(mean))
    );
  });
  // Ends lean toward their neighbor's tangent, as d3 does.
  const last = points.length - 1;
  tangents[0] = (3 * secant(0) - (tangents[1] ?? 0)) / 2;
  tangents[last] = (3 * secant(last - 1) - (tangents[last - 1] ?? 0)) / 2;

  const segments = [`M${first.x},${first.y}`];
  for (let i = 0; i < last; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (a === undefined || b === undefined) {
      continue;
    }
    const dx = (b.x - a.x) / 3;
    const ta = tangents[i] ?? 0;
    const tb = tangents[i + 1] ?? 0;
    segments.push(
      `C${a.x + dx},${a.y + dx * ta} ${b.x - dx},${b.y - dx * tb} ${b.x},${b.y}`,
    );
  }
  return segments.join(" ");
}
