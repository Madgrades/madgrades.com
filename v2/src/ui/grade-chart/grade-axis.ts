/**
 * The top of the grade chart's percent axis: the next multiple of 10 above
 * the tallest bar with room for its label (15% headroom), at most 100. So a
 * 31% tallest bar gets a 0 to 40 axis and the bars fill the chart.
 */
export function axisMax(tallestShare: number): number {
  const percent = Math.min(100, Math.max(0, tallestShare * 100));
  return Math.min(100, Math.max(10, Math.ceil((percent * 1.15) / 10) * 10));
}

/** The axis's ticks, every 10 percent from 0 to `max`. */
export function axisTicks(max: number): number[] {
  return Array.from({ length: max / 10 + 1 }, (_, i) => i * 10);
}
