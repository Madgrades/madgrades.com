// The enrollment chart's scales: a count axis from 0 with round ticks for
// bars, one zoomed to the counts for dots, and which terms get a label
// under the chart.

/** A count axis from 0 to `max`, with its ticks, lowest first. */
export interface CountAxis {
  readonly max: number;
  readonly ticks: readonly number[];
}

/**
 * An axis from 0 that fits `largest` with about three round steps (1, 2,
 * 2.5 or 5 times a power of ten), so its labels read as plain numbers.
 */
export function countAxis(largest: number): CountAxis {
  if (largest <= 0) {
    return { max: 1, ticks: [0, 1] };
  }
  const step = roundStep(largest / 3);
  const max = Math.ceil(largest / step) * step;
  return { max, ticks: ticksBetween(0, max, step) };
}

/** A count axis zoomed to the counts: from `min`, which may be above 0. */
export interface ZoomedCountAxis extends CountAxis {
  readonly min: number;
}

/**
 * The dots view's axis, zoomed to the counts as GPA by term's Dots view
 * zooms to its GPAs (`zoomedGpaAxis`): round steps around the lowest and
 * highest count, spanning at least a quarter of the bars' axis, as GPA's
 * spans at least 1.0 of its 0 to 4. A wobble of a few students then stays
 * small instead of filling the chart. Without counts, the bars' axis.
 */
export function zoomedCountAxis(
  values: readonly (number | undefined)[],
): ZoomedCountAxis {
  const counts = values.filter(
    (value): value is number => value !== undefined && Number.isFinite(value),
  );
  const highest = Math.max(0, ...counts);
  const full = countAxis(highest);
  if (counts.length === 0 || highest <= 0) {
    return { min: 0, ...full };
  }
  const lowest = Math.min(...counts);
  const minSpan = full.max / 4;
  const step = roundStep(Math.max(highest - lowest, minSpan) / 3);
  let min = Math.floor(lowest / step) * step;
  let max = Math.max(min + step, Math.ceil(highest / step) * step);
  while (max - min < minSpan) {
    max += step;
    if (max - min < minSpan && min > 0) {
      min = Math.max(0, min - step);
    }
  }
  return { min, max, ticks: ticksBetween(min, max, step) };
}

/**
 * The round step (1, 2, 2.5 or 5 times a power of ten) at or above
 * `rough`, whole: counts are whole students, so a step is at least one.
 */
function roundStep(rough: number): number {
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ??
    10 * power;
  return Math.max(1, Math.ceil(step));
}

function ticksBetween(min: number, max: number, step: number): number[] {
  const ticks: number[] = [];
  for (let tick = min; tick <= max; tick += step) {
    ticks.push(tick);
  }
  return ticks;
}

/**
 * Which of `count` terms get an x-axis label: the first, the last and
 * evenly spaced ones between, `labels` at most. Rounding can put a label a
 * single slot from the next on a short range, so a label nearer than about
 * one even step to the last kept one, or to the last term, is left out.
 */
export function labelledIndexes(count: number, labels: number): Set<number> {
  if (count <= labels) {
    return new Set(Array.from({ length: count }, (_, i) => i));
  }
  const spacing = (count - 1) / (labels - 1);
  const closest = spacing * 0.75;
  const kept = [0];
  for (let i = 1; i < labels - 1; i++) {
    const index = Math.round(i * spacing);
    const previous = kept.at(-1) ?? 0;
    if (index - previous >= closest && count - 1 - index >= closest) {
      kept.push(index);
    }
  }
  kept.push(count - 1);
  return new Set(kept);
}
