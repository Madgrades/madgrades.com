import type { TimeframePreset } from "../../domain/terms/timeframe.ts";

/** The endpoint that saves a timeframe preference cookie and redirects back. */
export const timeframeSwitchPath = "/timeframe";

/**
 * Strips explicit URL timeframe overrides (`range`, `from`, `to`, `termCode`)
 * so the newly chosen cookie preference takes effect immediately when returning
 * to the page.
 */
function stripTimeframeOverrides(url: URL): string {
  const params = new URLSearchParams(url.search);
  params.delete("range");
  params.delete("from");
  params.delete("to");
  params.delete("termCode");
  const query = params.toString();
  return query === "" ? url.pathname : `${url.pathname}?${query}`;
}

/** The link that switches the saved timeframe preset and returns to `current`. */
export function timeframeSwitchHref(
  preset: TimeframePreset,
  current: URL,
): string {
  const params = new URLSearchParams({
    to: preset,
    back: stripTimeframeOverrides(current),
  });
  return `${timeframeSwitchPath}?${params.toString()}`;
}

/**
 * Where a timeframe switch redirects: back to the page it came from on this
 * site only, with explicit URL timeframe overrides removed.
 */
export function timeframeReturnPath(back: string | null): string {
  const base = "https://madgrades.invalid";
  if (back?.startsWith("/") !== true) {
    return "/";
  }
  const url = new URL(back, base);
  if (url.origin !== base) {
    return "/";
  }
  return stripTimeframeOverrides(url);
}
