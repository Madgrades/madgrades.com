import { defaultLocale } from "../i18n/locale.ts";

/**
 * HTML pages stay fresh for 5 minutes in browsers and a day at Cloudflare's
 * edge, which may serve a stale copy for a week while it refreshes. Course
 * data changes about twice a year. Errors are never cached.
 */
export const pageCacheControl =
  "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800";

/** Not-found pages are cached briefly, so a fixed link recovers quickly. */
export const notFoundCacheControl = "public, max-age=60, s-maxage=600";

/**
 * Pages in another language than English stay out of shared caches:
 * Cloudflare ignores `Vary: Accept-Language, Cookie`, so an edge copy would
 * be served to every visitor of that URL (docs/DEPLOYMENT.md).
 */
export const localizedPageCacheControl = "private, max-age=300";

export function cacheControlFor(
  status: number,
  contentType: string | null,
  locale: string = defaultLocale,
): string | undefined {
  if (contentType?.startsWith("text/html") !== true) {
    return undefined;
  }
  if (locale !== defaultLocale && (status === 200 || status === 404)) {
    return localizedPageCacheControl;
  }
  if (status === 200) {
    return pageCacheControl;
  }
  if (status === 404) {
    return notFoundCacheControl;
  }
  return "no-store";
}
