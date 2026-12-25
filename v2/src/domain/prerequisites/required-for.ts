import { listingSubject } from "./checklist.ts";

/** Courses that list a course as a requisite, in one subject. */
export interface SubjectGroup<T> {
  /** Such as `COMP SCI`. */
  readonly subject: string;
  readonly courses: readonly T[];
}

/** The courses that list a course as a requisite, by subject. */
export interface RequiredFor<T> {
  readonly total: number;
  /** Largest subject first, ties by subject; courses by number. */
  readonly groups: readonly SubjectGroup<T>[];
}

const courseNumber = (listing: string) =>
  Number.parseInt(listing.slice(listing.lastIndexOf(" ") + 1), 10);

/**
 * Groups courses by the subject of their first listing, so a cross-listed
 * course counts once, under the subject its page names first.
 */
export function requiredFor<T extends { readonly codes: readonly string[] }>(
  courses: readonly T[],
): RequiredFor<T> {
  const bySubject = new Map<string, T[]>();
  for (const course of courses) {
    const subject = listingSubject(course.codes[0] ?? "");
    const group = bySubject.get(subject);
    if (group === undefined) {
      bySubject.set(subject, [course]);
    } else {
      group.push(course);
    }
  }
  const groups = [...bySubject]
    .map(([subject, list]) => ({
      subject,
      courses: list.sort(
        (a, b) =>
          courseNumber(a.codes[0] ?? "") - courseNumber(b.codes[0] ?? "") ||
          (a.codes[0] ?? "").localeCompare(b.codes[0] ?? ""),
      ),
    }))
    .sort(
      (a, b) =>
        b.courses.length - a.courses.length ||
        a.subject.localeCompare(b.subject),
    );
  return { total: courses.length, groups };
}
