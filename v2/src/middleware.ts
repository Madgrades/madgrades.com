import { defineMiddleware } from "astro:middleware";
import { withLocale, type RenderLocale } from "./i18n/i18n.ts";
import { localeCookie, negotiateLocale } from "./i18n/locale.ts";
import { cacheControlFor } from "./site/cache-control.ts";
import { lookCookie, lookFor } from "./site/look.ts";

/**
 * Every request: the visitor's language, the look switch, and the
 * Cache-Control that lets Cloudflare serve pages from its edge.
 */
export const onRequest = defineMiddleware((context, next) => {
  const locale: RenderLocale =
    import.meta.env.DEV && context.url.searchParams.get("lang") === "pseudo"
      ? "pseudo"
      : negotiateLocale(
          context.cookies.get(localeCookie)?.value,
          context.request.headers.get("accept-language"),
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
  // The whole render, streamed body included, runs inside the locale.
  return withLocale(locale, async () => {
    const response = await next();
    const contentType = response.headers.get("content-type");
    const cacheControl = cacheControlFor(response.status, contentType, locale);
    if (cacheControl !== undefined && !response.headers.has("cache-control")) {
      response.headers.set("cache-control", cacheControl);
    }
    if (contentType?.startsWith("text/html") === true) {
      // The language comes from the cookie or the browser, not the URL.
      response.headers.set("vary", "Accept-Language, Cookie");
    }
    return response;
  });
});
