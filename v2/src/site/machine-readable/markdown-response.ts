import {
  noStoreCacheControl,
  sharedPageCacheControl,
} from "../cache-control.ts";
import { canonicalUrl } from "./canonical-url.ts";

/** A page's markdown version, or why there is none. */
export type MarkdownPage =
  | {
      readonly kind: "ready";
      /** The HTML page's path, such as `/courses/<id>`. */
      readonly path: string;
      readonly markdown: string;
      /** Whether search engines must leave it out, as they do its HTML page. */
      readonly noindex: boolean;
    }
  /** A legacy ID: the HTML path of where the page is now. */
  | { readonly kind: "moved"; readonly path: string }
  | { readonly kind: "not-found" };

/**
 * How the markdown was asked for: its own URL (`/courses/<id>.md`), which
 * caches like a page, or `Accept: text/markdown` at the HTML URL, which
 * never goes in a shared cache, since Cloudflare's key has no Accept and
 * would hand the markdown to browsers (docs/DEPLOYMENT.md, "Crawlers").
 */
export type MarkdownRoute = "md-url" | "negotiated";

/** The `.md` URL of an HTML page's path. */
export function markdownPath(path: string): string {
  return `${path}.md`;
}

interface MediaRange {
  readonly type: string;
  readonly q: number;
}

function mediaRanges(accept: string): MediaRange[] {
  return accept.split(",").map((part) => {
    const [type = "", ...params] = part.split(";").map((p) => p.trim());
    const q = params
      .map((p) => /^q=([\d.]+)$/i.exec(p)?.[1])
      .find((v) => v !== undefined);
    return { type: type.toLowerCase(), q: q === undefined ? 1 : Number(q) };
  });
}

/**
 * Whether an Accept header asks for markdown over HTML: `text/markdown` is
 * listed and HTML isn't preferred to it. Browsers never list markdown.
 */
export function prefersMarkdown(accept: string | null): boolean {
  if (accept === null) {
    return false;
  }
  const ranges = mediaRanges(accept);
  const qOf = (type: string) =>
    Math.max(0, ...ranges.filter((r) => r.type === type).map((r) => r.q));
  const markdown = qOf("text/markdown");
  return markdown > 0 && markdown >= qOf("text/html");
}

/** The response for a markdown page. */
export function markdownResponse(
  page: MarkdownPage,
  route: MarkdownRoute,
): Response {
  const negotiated = route === "negotiated";
  const headers = new Headers({
    "content-type": "text/markdown; charset=utf-8",
    "cache-control": negotiated ? noStoreCacheControl : sharedPageCacheControl,
  });
  if (negotiated) {
    headers.set("vary", "Accept");
  }
  switch (page.kind) {
    case "ready":
      // Search engines index the HTML page, not this copy of it.
      headers.set("link", `<${canonicalUrl(page.path)}>; rel="canonical"`);
      if (page.noindex) {
        headers.set("x-robots-tag", "noindex");
      }
      return new Response(page.markdown, { headers });
    case "moved":
      return new Response(null, {
        status: 301,
        headers: {
          location: negotiated ? page.path : markdownPath(page.path),
          "cache-control": headers.get("cache-control") ?? noStoreCacheControl,
        },
      });
    case "not-found":
      headers.set("cache-control", noStoreCacheControl);
      return new Response("# Not found\n\nNo page at this address.\n", {
        status: 404,
        headers,
      });
  }
}
