import { isPandemicTerm } from "../../domain/terms/pandemic-terms.ts";
import { coordinate } from "../chart-geometry/chart-geometry.ts";

/** Where the COVID-19 semesters' band sits, in a chart's viewBox units. */
export interface PandemicBand {
  readonly x: string;
  readonly width: string;
  /** The band's right edge. */
  readonly end: string;
}

/**
 * The band over the pandemic terms' columns, from the first one's left edge
 * to the last one's right edge; undefined when the chart has none.
 * Columns are `slotStep` of `width` each, in `termCodes` order.
 */
export function pandemicBand(
  termCodes: readonly number[],
  slotStep: number,
  width: number,
): PandemicBand | undefined {
  const first = termCodes.findIndex(isPandemicTerm);
  const last = termCodes.findLastIndex(isPandemicTerm);
  if (first === -1) {
    return undefined;
  }
  return {
    x: coordinate(first * slotStep * width),
    width: coordinate((last - first + 1) * slotStep * width),
    end: coordinate((last + 1) * slotStep * width),
  };
}
