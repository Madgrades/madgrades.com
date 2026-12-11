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

/** A link as the share drawer shows it: the host, then the rest split so
 *  the head can be cut with an ellipsis while the tail stays whole. */
export interface DisplayUrlParts {
  readonly host: string;
  readonly head: string;
  readonly tail: string;
}

/** How many characters at the end of a link always stay visible. */
const displayTailLength = 10;

/**
 * Splits a link for display without its scheme, the way browsers show
 * links: `madgrades.com` then `/courses/...`. A bare host shows on its own.
 */
export function displayUrlParts(rawUrl: string): DisplayUrlParts {
  const parsed = new URL(rawUrl);
  const rest =
    parsed.pathname === "/" && parsed.search === ""
      ? ""
      : `${parsed.pathname}${parsed.search}`;
  const tailLength = Math.min(displayTailLength, Math.floor(rest.length / 2));
  return {
    host: parsed.host,
    head: rest.slice(0, rest.length - tailLength),
    tail: rest.slice(rest.length - tailLength),
  };
}
