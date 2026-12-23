import type { Subject } from "../../domain/course/course.ts";
import { subjectPath } from "../../domain/url/entity-path.ts";

/** Pages that exist whatever the data. */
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

/**
 * The sitemap: the fixed pages and every subject with grades. Subject
 * pages link to their courses and courses to their instructors, so a
 * crawler finds the rest from here without the site listing every course
 * (one cached API call, not hundreds).
 */
export function sitemapXml(
  origin: string,
  subjects: ReadonlyMap<string, Subject>,
): string {
  const subjectPaths = [...subjects.values()]
    .filter((s) => s.graded > 0)
    .map((s) => subjectPath(s))
    .sort();
  const urls = [...fixedPaths, ...subjectPaths].map(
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
