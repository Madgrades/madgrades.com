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
