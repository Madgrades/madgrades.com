import type { APIRoute } from "astro";
import {
  localeCookie,
  localeCookieMaxAge,
  parseLocale,
} from "../i18n/locale.ts";
import { returnPath } from "../ui/language-switcher/language-switch.ts";

/**
 * Saves the visitor's language in a cookie and sends them back to the page
 * they were on, so the switcher works as a plain link with no JavaScript.
 * The cookie is written on the response itself, so it is the same however
 * the response is served.
 */
export const GET: APIRoute = ({ url }) => {
  const locale = parseLocale(url.searchParams.get("to"));
  const headers = new Headers({
    location: returnPath(url.searchParams.get("back")),
    "cache-control": "no-store",
  });
  if (locale !== undefined) {
    headers.set(
      "set-cookie",
      `${localeCookie}=${locale}; Path=/; Max-Age=${String(localeCookieMaxAge)}; SameSite=Lax`,
    );
  }
  return new Response(null, { status: 303, headers });
};
