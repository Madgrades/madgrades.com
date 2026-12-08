import { createHash } from "node:crypto";

/**
 * Data that islands need only once they are used, served as a JSON file
 * named by a hash of its contents, so pages carry only its URL and
 * browsers keep the file until the contents change.
 */
export interface HashedJson {
  /** The file's path on this site, such as `/subject-names/1a2b3c.json`. */
  readonly url: string;
  readonly json: string;
}

/** Long enough that two versions of a file never share a name. */
const hashLength = 16;

/** `value` as a file in the route folder `folder` (a page under src/pages). */
export function hashedJson(folder: string, value: unknown): HashedJson {
  const json = JSON.stringify(value);
  const hash = createHash("sha256")
    .update(json)
    .digest("base64url")
    .slice(0, hashLength);
  return { url: `/${folder}/${hash}.json`, json };
}

/** Kept by browsers and Cloudflare for a year: the name changes with the contents. */
export const immutableCacheControl = "public, max-age=31536000, immutable";

/**
 * For a name that is not the current one, as from a page rendered before
 * the data changed: today's contents, kept only briefly.
 */
export const staleNameCacheControl = "public, max-age=300";

/** The route's answer for the file name `requested` (without `.json`). */
export function hashedJsonResponse(
  file: HashedJson,
  folder: string,
  requested: string | undefined,
): Response {
  const current = file.url === `/${folder}/${requested ?? ""}.json`;
  return new Response(file.json, {
    headers: {
      "content-type": "application/json",
      "cache-control": current ? immutableCacheControl : staleNameCacheControl,
    },
  });
}
