// Chart axis labels, kept out of format.ts: that module rides in every
// island's shared runtime, and only chart axes need this.
import { formatCount, formatRoughGpa } from "./format.ts";
import type { Locale } from "./locale.ts";

/**
 * A chart axis's tick labels: whole numbers, such as `0` to `4`, or all with
 * a decimal when any tick has one, such as `2.5`, `3.0`, `3.5`.
 */
export function formatAxisTicks(
  ticks: readonly number[],
  locale?: Locale,
): string[] {
  const whole = ticks.every((tick) => Number.isInteger(tick));
  return ticks.map((tick) =>
    whole ? formatCount(tick, locale) : formatRoughGpa(tick, locale),
  );
}
