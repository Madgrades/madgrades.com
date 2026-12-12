// The enrollment chart's scales: a count axis from 0 with round ticks, and
// which terms get a label under the chart.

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
  const rough = largest / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ??
    10 * power;
  // Counts are whole students, so a step is at least one.
  const wholeStep = Math.max(1, Math.ceil(step));
  const max = Math.ceil(largest / wholeStep) * wholeStep;
  const ticks: number[] = [];
  for (let tick = 0; tick <= max; tick += wholeStep) {
    ticks.push(tick);
  }
  return { max, ticks };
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
