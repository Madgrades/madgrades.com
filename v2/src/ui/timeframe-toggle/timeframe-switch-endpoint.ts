import type { APIRoute } from "astro";
import { SITE_ORIGIN } from "astro:env/server";
import {
  parseTimeframePreset,
  timeframeCookie,
  timeframeCookieMaxAge,
} from "../../domain/terms/timeframe.ts";
import { formatPreferenceCookie, isHttpsOrigin } from "../../site/cookie.ts";
import { timeframeReturnPath } from "./timeframe-switch.ts";

/**
 * Saves the visitor's preferred timeframe preset in an SSR cookie and redirects
 * back to the page they were on, so the footer toggle works with zero JS and
 * zero CLS on the reloaded page. The cookie is not HttpOnly because
 * `course-filters.astro` also writes it when clicking a course preset.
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
      formatPreferenceCookie({
        name: timeframeCookie,
        value: preset,
        maxAge: timeframeCookieMaxAge,
        httpOnly: false,
        secure: isHttpsOrigin(SITE_ORIGIN),
      }),
    );
  }
  return new Response(null, { status: 303, headers });
};
