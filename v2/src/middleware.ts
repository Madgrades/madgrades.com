import { defineMiddleware } from "astro:middleware";
import { activateLocale } from "./i18n/i18n.ts";
import { cacheControlFor } from "./site/cache-control.ts";
import { lookCookie, lookFor } from "./site/look.ts";

/**
 * Every request: the pseudo-locale and look switches, and the Cache-Control that lets Cloudflare serve pages from
 * its edge.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  activateLocale(
    import.meta.env.DEV && context.url.searchParams.get("lang") === "pseudo"
      ? "pseudo"
      : "en",
  );
  context.locals.look = "parity";
  if (import.meta.env.DEV) {
    const asked = context.url.searchParams.get("theme");
    context.locals.look = lookFor(
      asked,
      context.cookies.get(lookCookie)?.value,
    );
    if (asked !== null) {
      context.cookies.set(lookCookie, context.locals.look, {
        path: "/",
        sameSite: "lax",
      });
    }
  }
  const response = await next();
  const cacheControl = cacheControlFor(
    response.status,
    response.headers.get("content-type"),
  );
  if (cacheControl !== undefined && !response.headers.has("cache-control")) {
    response.headers.set("cache-control", cacheControl);
  }
  return response;
});
