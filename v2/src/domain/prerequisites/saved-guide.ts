const ARCHIVE_PATH =
  /^https:\/\/github\.com\/Madgrades\/madgrades-pdf-archive\/blob\/[0-9a-f]+\/catalog\/([^/]+)\/([^/]+\.pdf)$/;

/**
 * Madgrades' saved copy of a Guide PDF, opened in the browser at `page` like
 * a grade report (`/sources/catalog/<edition>/<file>`), from the archive URL
 * the API gives. Any other URL is kept as it is.
 */
export function savedGuideHref(
  archiveUrl: string,
  page: number | undefined,
): string {
  const match = ARCHIVE_PATH.exec(archiveUrl);
  if (match === null) {
    return archiveUrl;
  }
  const [, edition = "", file = ""] = match;
  const path = `/sources/catalog/${edition}/${file}`;
  return page === undefined ? path : `${path}#page=${String(page)}`;
}
