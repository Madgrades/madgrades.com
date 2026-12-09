import { levelOf } from "../../domain/course/course-cues.ts";
import type { CourseCardView } from "../../domain/listing/list-views.ts";
import type { CourseLevel } from "./search-query.ts";

/** A subject group in the queryless catalog view. */
export interface CatalogGroup {
  readonly subject: string;
  readonly courses: readonly CourseCardView[];
}

/**
 * Whether any of a course's listings sits in the requested level band.
 * 700 covers 700-level and above (graduate courses).
 */
export function courseMatchesLevel(
  course: Pick<CourseCardView, "codes">,
  level: CourseLevel,
): boolean {
  return course.codes.some((code) => {
    const band = levelOf(code);
    if (band === undefined) {
      return false;
    }
    return level === 700 ? band >= 700 : band === level;
  });
}

function splitCode(code: string | undefined): {
  subject: string;
  number: number;
} {
  if (code === undefined) {
    return { subject: "", number: Number.MAX_SAFE_INTEGER };
  }
  const match = /^(.+?)\s+(\d+)\s*$/.exec(code);
  if (match?.[1] === undefined || match[2] === undefined) {
    return { subject: code.trim(), number: Number.MAX_SAFE_INTEGER };
  }
  return { subject: match[1].trim(), number: Number(match[2]) };
}

/**
 * Groups courses by their primary subject abbreviation (A to Z) and orders
 * each group by course number ascending, so `/search` without a query reads
 * like a course catalog rather than a volume-sorted list.
 */
export function groupCatalogCourses(
  courses: readonly CourseCardView[],
  locale: string,
): readonly CatalogGroup[] {
  const groups = new Map<string, CourseCardView[]>();
  for (const course of courses) {
    const { subject } = splitCode(course.codes[0]);
    const list = groups.get(subject) ?? [];
    list.push(course);
    groups.set(subject, list);
  }
  const collator = new Intl.Collator(locale, { sensitivity: "base" });
  return [...groups.entries()]
    .sort(([a], [b]) => collator.compare(a, b))
    .map(([subject, list]) => ({
      subject,
      courses: list.sort((a, b) => {
        const na = splitCode(a.codes[0]).number;
        const nb = splitCode(b.codes[0]).number;
        return na !== nb ? na - nb : collator.compare(a.title, b.title);
      }),
    }));
}
