import type { Subject } from "../../domain/course/course.ts";
import {
  courseCanonicalPath,
  majorPath,
  subjectPath,
} from "../../domain/url/entity-path.ts";

/** Pages that exist whatever the data, `/labs` while it lists something. */
const fixedPaths = [
  "/",
  "/about",
  "/privacy",
  "/terms-of-use",
  "/whats-new",
  "/labs",
  "/ai",
  "/search",
  "/subjects",
  "/instructors",
  "/terms",
] as const;

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/** What the sitemap lists depending on which features are launched. */
export interface SitemapFeatures {
  /** Whether /labs has anything to try. */
  readonly labs: boolean;
  /** Every major's slug once `majors` is launched, else undefined. */
  readonly majorSlugs: readonly string[] | undefined;
}

/**
 * The sitemap: the fixed pages, and every subject and course with grades,
 * at their canonical URLs. About 12,000 in all, well inside the format's
 * 50,000 URLs and 50 MB a file. Instructor pages are noindex, so they are
 * never listed. A requisites page or a catalog tag's list is linked from its
 * course's page, and which courses have one isn't known without loading
 * them, so neither is listed.
 */
export function sitemapXml(
  origin: string,
  subjects: ReadonlyMap<string, Subject>,
  courseCodes: readonly string[],
  features: SitemapFeatures,
): string {
  const subjectPaths = [...subjects.values()]
    .filter((s) => s.graded > 0)
    .map((s) => subjectPath(s))
    .sort();
  const coursePaths = courseCodes
    .map((code) => courseCanonicalPath({ code }))
    .sort();
  const majorPaths =
    features.majorSlugs === undefined
      ? []
      : ["/majors", ...features.majorSlugs.map(majorPath).sort()];
  const urls = [
    ...fixedPaths.filter((path) => path !== "/labs" || features.labs),
    ...subjectPaths,
    ...coursePaths,
    ...majorPaths,
  ].map(
    (path) =>
      `  <url><loc>${escapeXml(new URL(path, origin).href)}</loc></url>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}
