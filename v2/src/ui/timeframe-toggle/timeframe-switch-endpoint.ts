import type { APIRoute } from "astro";
import {
  parseTimeframePreset,
  timeframeCookie,
  timeframeCookieMaxAge,
} from "../../domain/terms/timeframe.ts";
import { timeframeReturnPath } from "./timeframe-switch.ts";

/**
 * Saves the visitor's preferred timeframe preset in an SSR cookie and redirects
 * back to the page they were on, so the footer toggle works with zero JS and
 * zero CLS on the reloaded page.
 */
export const GET: APIRoute = ({ url }) => {
  const preset = parseTimeframePreset(url.searchParams.get("to"));
  const headers = new Headers({
    location: timeframeReturnPath(url.searchParams.get("back")),
    "cache-control": "no-store",
  });
  if (preset !== undefined) {
    headers.set(
      "set-cookie",
      `${timeframeCookie}=${preset}; Path=/; Max-Age=${String(timeframeCookieMaxAge)}; SameSite=Lax`,
    );
  }
  return new Response(null, { status: 303, headers });
};
