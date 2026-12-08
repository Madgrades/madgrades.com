/**
 * Every HTML page stays fresh for 5 minutes in the visitor's browser and is
 * never stored by a shared cache. Pages render in English or Chinese at the
 * same URL, chosen from the `lang` cookie or `Accept-Language`, and
 * Cloudflare ignores `Vary: Accept-Language, Cookie`, so an edge copy would
 * be served to every visitor of that URL (docs/DEPLOYMENT.md, #207).
 */
export const pageCacheControl = "private, max-age=300";

/** Server errors are never cached. */
export const errorCacheControl = "no-store";

export function cacheControlFor(
  status: number,
  contentType: string | null,
): string | undefined {
  if (contentType?.startsWith("text/html") !== true) {
    return undefined;
  }
  if (status === 200 || status === 404) {
    return pageCacheControl;
  }
  return errorCacheControl;
}
