import type { Course, Subject } from "../../../domain/course/course.ts";
import type { CourseView } from "../../../domain/course/course-view.ts";
import { t } from "../../../i18n/i18n.ts";
import { termName } from "../../../i18n/term-name.ts";
import { coursePageMessages as m } from "./course-page.messages.ts";

/** The course's codes, such as ["COMP SCI 577"], one per subject. */
export function subjectCodes(
  course: Pick<Course, "subjectCodes" | "number">,
  subjects: ReadonlyMap<string, Subject>,
): string[] {
  return course.subjectCodes.map(
    (code) => `${subjects.get(code)?.abbreviation ?? code} ${course.number}`,
  );
}

/** The listings a course page's heading shows. */
export interface HeadingListings {
  /** The main listing, such as `COMP SCI 252`: the one most students took. */
  readonly main: string;
  /** The next listings, shown after "Also". */
  readonly also: readonly string[];
  /** The rest, counted as "+N more". */
  readonly more: readonly string[];
}

/** How many listings "Also" names before "+N more". */
const alsoShown = 2;

/**
 * The heading's listings: the latest term's, the one most students took
 * first, as the API orders `latestSubjectCodes`. A course without them
 * falls back to every subject it was listed under.
 */
export function headingListings(
  course: Pick<Course, "subjectCodes" | "number">,
  latestSubjectCodes: readonly string[],
  subjects: ReadonlyMap<string, Subject>,
): HeadingListings {
  const listings = subjectCodes(
    {
      subjectCodes:
        latestSubjectCodes.length > 0
          ? latestSubjectCodes
          : course.subjectCodes,
      number: course.number,
    },
    subjects,
  );
  return {
    main: listings[0] ?? course.number,
    also: listings.slice(1, 1 + alsoShown),
    more: listings.slice(1 + alsoShown),
  };
}

/** What the chart shows: "Cumulative", an instructor, a term, or both. */
export function selectionLabel(view: CourseView): string {
  const instructor = view.instructorOptions.find(
    (i) => i.id === view.selection.instructorId,
  );
  const term = view.termOptions.find((t) => t.code === view.selection.termCode);
  if (instructor !== undefined && term !== undefined) {
    return t(m.instructorAndTerm, {
      instructor: instructor.name,
      term: termName(term),
    });
  }
  return (
    instructor?.name ??
    (term === undefined ? undefined : termName(term)) ??
    t(m.cumulative)
  );
}
