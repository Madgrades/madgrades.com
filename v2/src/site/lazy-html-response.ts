import { currentLocale } from "../i18n/i18n.ts";
import {
  noStoreCacheControl,
  sharedPageCacheControl,
} from "./cache-control.ts";

/** Request locals needed to decide whether a lazy fragment may be edge-cached. */
export interface LazyHtmlLocals {
  readonly timeframePreset?: App.Locals["timeframePreset"];
  readonly flags: Pick<App.Locals["flags"], "optedIn">;
}

/**
 * JSON `{ html }` response for a deferred page fragment: never indexed, cached
 * at the edge for default English visitors like the page it belongs to, and
 * `private, no-store` otherwise.
 */
export function lazyHtmlResponse(
  html: string,
  locals: LazyHtmlLocals,
): Response {
  const shareable =
    currentLocale() === "en" &&
    (locals.timeframePreset ?? "all") === "all" &&
    locals.flags.optedIn.length === 0;
  return new Response(JSON.stringify({ html }), {
    headers: {
      "content-type": "application/json",
      "cache-control": shareable ? sharedPageCacheControl : noStoreCacheControl,
      vary: "Accept-Language, Cookie",
      "x-robots-tag": "noindex",
    },
  });
}

/** Uncached JSON 404 for an unknown or invalid lazy fragment request. */
export function lazyHtmlNotFound(): Response {
  return new Response(JSON.stringify({ error: "Not found" }), {
    status: 404,
    headers: {
      "content-type": "application/json",
      "cache-control": noStoreCacheControl,
      "x-robots-tag": "noindex",
    },
  });
}
