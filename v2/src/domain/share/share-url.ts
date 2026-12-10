import {
  applyTimeframeParams,
  isScopedTimeframe,
  type Timeframe,
} from "../terms/timeframe.ts";

/** Event name dispatched by client islands (such as ShortlistCompare) to open the shared drawer. */
export const shareDrawerEvent = "madgrades:share";

export interface ShareDrawerDetail {
  readonly url: string;
  readonly title?: string | undefined;
}

/**
 * Builds the canonical shareable URL for the current view.
 *
 * Preserves active path and query parameters (`termCode`, `instructorId`,
 * `compareWith`, `baseline`, `levels`, `term`, `courses`, `view`, `range`,
 * `from`, `to`), strips any URL hash, and ensures an active non-default
 * timeframe (for example from the visitor's cookie) is encoded in the query
 * string when not already present.
 */
export function buildShareUrl(
  rawUrl: string,
  timeframe?: Timeframe,
): string {
  const parsed = new URL(rawUrl);
  parsed.hash = "";

  if (
    timeframe !== undefined &&
    isScopedTimeframe(timeframe) &&
    !parsed.searchParams.has("range") &&
    !parsed.searchParams.has("from") &&
    !parsed.searchParams.has("to") &&
    !parsed.searchParams.has("termCode")
  ) {
    applyTimeframeParams(parsed.searchParams, timeframe);
  }

  return parsed.toString();
}
