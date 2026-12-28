import { defineMiddleware } from "astro:middleware";
import { SITE_ORIGIN } from "astro:env/server";
import { ApiTiming, serverTiming } from "./api/server/api-timing.ts";
import { recordPageView } from "./api/server/site-api.ts";
import {
  parseTimeframePreset,
  timeframeCookie,
} from "./domain/terms/timeframe.ts";
import { withLocale, type RenderLocale } from "./i18n/i18n.ts";
import { localeCookie, negotiateLocale } from "./i18n/locale.ts";
import { cacheControlFor } from "./site/cache-control.ts";
import { isHttpsOrigin } from "./site/cookie.ts";
import { flagsForRequest } from "./site/flags/flag-settings.ts";
import { lookCookie, lookFor } from "./site/look.ts";
import { checkFeatureSettings } from "./site/readiness/feature-settings.ts";
import { allowsChange } from "./site/same-origin-post.ts";
import { securityHeadersFor } from "./site/security-headers.ts";

// A beta or production server without its feature settings stops here,
// before it listens, naming each missing variable.
checkFeatureSettings();

/**
 * Astro always answers its 500 page with 500, so the error page marks the
 * API's rate limit with Retry-After (src/pages/500.astro), and this answers
 * it as the 429 it is.
 */
function withRateLimitStatus(response: Response): Response {
  if (response.status !== 500 || !response.headers.has("retry-after")) {
    return response;
  }
  return new Response(response.body, {
    status: 429,
    statusText: "Too Many Requests",
    headers: response.headers,
  });
}

/**
 * Every request: the visitor's language, the look switch, the error page's
 * status, the Cache-Control that lets Cloudflare share English pages and
 * keeps everything else out of shared caches (src/site/cache-control.ts),
 * the visitor's feature flags (src/site/flags/), and a Server-Timing header
 * with the render, its API calls and whether the site's API cache answered
 * them, to see where a cold load's time goes.
 */
export const onRequest = defineMiddleware((context, next) => {
  const started = performance.now();
  if (
    !allowsChange(
      context.request.method,
      context.request.headers.get("origin"),
      SITE_ORIGIN,
    )
  ) {
    return new Response("Cross-site form posts are not allowed", {
      status: 403,
      headers: { "content-type": "text/plain", "cache-control": "no-store" },
    });
  }
  context.locals.apiTiming = new ApiTiming();
  const locale: RenderLocale =
    import.meta.env.DEV && context.url.searchParams.get("lang") === "pseudo"
      ? "pseudo"
      : negotiateLocale(
          context.cookies.get(localeCookie)?.value,
          context.request.headers.get("accept-language"),
        );
  const timeframePreset =
    parseTimeframePreset(context.cookies.get(timeframeCookie)?.value) ?? "all";
  context.locals.timeframePreset = timeframePreset;
  const flags = flagsForRequest(context.request, context.cookies, new Date());
  context.locals.flags = flags;
  // A visitor with their own flags on gets pages no one else may: never
  // shared by a cache, never indexed (crawlers get no such flag anyway).
  const flagged = flags.optedIn.length > 0;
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
        httpOnly: true,
        secure: isHttpsOrigin(SITE_ORIGIN),
      });
    }
  }
  // The whole render, streamed body included, runs inside the locale.
  return withLocale(locale, async () => {
    const response = withRateLimitStatus(await next());
    const contentType = response.headers.get("content-type");
    const cacheControl = cacheControlFor({
      method: context.request.method,
      path: context.url.pathname,
      status: response.status,
      contentType,
      locale,
      timeframe: timeframePreset,
      // Cookies set through Astro join the response after this runs.
      setsCookie:
        response.headers.has("set-cookie") ||
        !context.cookies.headers().next().done,
      flagged,
    });
    if (
      cacheControl !== undefined &&
      (cacheControl.force || !response.headers.has("cache-control"))
    ) {
      response.headers.set("cache-control", cacheControl.value);
    }
    if (
      !flagged &&
      context.request.method === "GET" &&
      response.status === 200 &&
      contentType?.startsWith("text/html") === true
    ) {
      recordPageView(context.request, context.url);
    }
    if (contentType?.startsWith("text/html") === true) {
      // The language comes from the cookie or the browser, not the URL, and
      // `Accept: text/markdown` gets course, instructor and subject pages
      // as markdown.
      response.headers.set("vary", "Accept, Accept-Language, Cookie");
    } else if (flagged) {
      response.headers.append("vary", "Cookie");
    }
    if (flagged) {
      response.headers.set("x-robots-tag", "noindex");
    }
    for (const [name, value] of securityHeadersFor(contentType)) {
      response.headers.set(name, value);
    }
    response.headers.set(
      "server-timing",
      serverTiming(performance.now() - started, context.locals.apiTiming),
    );
    return response;
  });
});
