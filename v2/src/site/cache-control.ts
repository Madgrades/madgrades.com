import type { TimeframePreset } from "../domain/terms/timeframe.ts";
import type { RenderLocale } from "../i18n/i18n.ts";

/**
 * English pages that every visitor sees the same: browsers revalidate each
 * time, and Cloudflare keeps a copy for 5 minutes (plus a minute served
 * stale while it refetches). Pages render in English or Chinese at the same
 * URL and Cloudflare ignores `Vary`, so only English is ever shared, and the
 * zone's cache rule skips every request that could render Chinese
 * (docs/DEPLOYMENT.md, "Edge cache").
 */
export const sharedPageCacheControl =
  "public, max-age=0, s-maxage=300, stale-while-revalidate=60";

/**
 * Never stored anywhere: errors, cookies, Chinese pages, /lang, and every
 * answer to a visitor with a feature flag of their own on.
 */
export const noStoreCacheControl = "private, no-store";

/** What a response's Cache-Control depends on. */
export interface CacheInput {
  method: string;
  path: string;
  status: number;
  contentType: string | null;
  /** The language the page rendered in. */
  locale: RenderLocale;
  /** The visitor's saved timeframe cookie preset (defaults to "all"). */
  timeframe?: TimeframePreset;
  /** True when the response sets a cookie. */
  setsCookie: boolean;
  /**
   * True when the visitor has an internal or labs flag on, so the answer is
   * theirs alone (src/site/flags/), whatever its type or status.
   */
  flagged: boolean;
}

/** Preference-switching routes that set a cookie and redirect back. */
function isPreferenceSwitch(path: string): boolean {
  return (
    path === "/lang" ||
    path.startsWith("/lang/") ||
    path === "/timeframe" ||
    path.startsWith("/timeframe/")
  );
}

/**
 * The Cache-Control a response must carry, or undefined to keep the
 * route's own (non-HTML answers such as `/suggest` and `/healthz`).
 * `force` is true when the value replaces one the route set.
 */
export function cacheControlFor(
  input: CacheInput,
): { value: string; force: boolean } | undefined {
  if (input.setsCookie || input.flagged || isPreferenceSwitch(input.path)) {
    return { value: noStoreCacheControl, force: true };
  }
  if (input.contentType?.startsWith("text/html") !== true) {
    return undefined;
  }
  const shareable =
    (input.method === "GET" || input.method === "HEAD") &&
    input.status === 200 &&
    input.locale === "en" &&
    (input.timeframe ?? "all") === "all";
  return {
    value: shareable ? sharedPageCacheControl : noStoreCacheControl,
    force: false,
  };
}
