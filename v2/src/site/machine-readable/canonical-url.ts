/**
 * The address search results and citations should use for a page: always
 * madgrades.com, whichever host served it (staging, a local server).
 */
export const canonicalOrigin = "https://madgrades.com";

/** The canonical URL of a path such as `/courses/<id>`. */
export function canonicalUrl(path: string): string {
  return new URL(path, canonicalOrigin).href;
}
