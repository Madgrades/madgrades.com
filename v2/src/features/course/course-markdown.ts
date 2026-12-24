import { termSourceMap } from "../../domain/course/term-source.ts";
import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Course, Subject } from "../../domain/course/course.ts";
import type { CourseView } from "../../domain/course/course-view.ts";
import {
  courseCanonicalPath,
  subjectPath,
} from "../../domain/url/entity-path.ts";
import { formatGpa } from "../../i18n/format.ts";
import { withLocale } from "../../i18n/i18n.ts";
import {
  gradeSummary,
  gradeTable,
  markdownDocument,
  markdownLink,
  markdownTable,
  pageIntro,
  recentTerms,
  sourcesSection,
} from "../../site/machine-readable/markdown-grades.ts";
import type { MarkdownPage } from "../../site/machine-readable/markdown-response.ts";
import { subjectCodes } from "./course-page/course-labels.ts";
import { loadCourse } from "./load-course.ts";

/** How many instructors the markdown lists; the page has them all. */
export const instructorLimit = 20;

/** The course page as markdown, in English. */
export function courseMarkdown(
  course: Course,
  subjects: ReadonlyMap<string, Subject>,
  view: CourseView,
): string {
  const path = courseCanonicalPath(course);
  const codes = subjectCodes(course, subjects);
  const listings = course.subjectCodes.map((code, i) => {
    const subject = subjects.get(code);
    const label = codes[i] ?? code;
    return subject === undefined
      ? label
      : `${label} (${markdownLink(subject.name, subjectPath(subject))})`;
  });
  const instructors = view.instructorOptions.slice(0, instructorLimit);
  const more = view.instructorOptions.length - instructors.length;
  const termSources = termSourceMap(view.termSources);
  return markdownDocument([
    [
      pageIntro(`${codes.join(", ")}: ${course.title}`, path),
      `- Listed as: ${listings.join("; ")}`,
      gradeSummary(view.cumulative, view.range),
    ].join("\n"),
    gradeTable(view.cumulative),
    recentTerms(view.cumulativeGpaSeries),
    instructors.length === 0
      ? ""
      : [
          "## Instructors",
          "",
          markdownTable(
            ["Instructor", "GPA", "Years"],
            instructors.map((i) => [
              markdownLink(i.name, `/instructors/${encodeURIComponent(i.id)}`),
              i.gpa === undefined ? "" : formatGpa(i.gpa),
              i.years === undefined
                ? ""
                : `${String(i.years.first)}-${String(i.years.last)}`,
            ]),
          ),
          ...(more > 0 ? ["", `${String(more)} more on the page.`] : []),
        ].join("\n"),
    sourcesSection({
      path,
      grades: view.cumulative,
      series: view.cumulativeGpaSeries,
      sourceOf: (code) => termSources.get(code),
    }),
  ]);
}

/** Loads a course's markdown page: one call, as the HTML page makes. */
export async function loadCourseMarkdown(
  api: VisitorApi,
  id: string,
): Promise<MarkdownPage> {
  const { first } = await loadCourse(
    api,
    id,
    { instructorId: undefined, termCode: undefined },
    undefined,
  );
  switch (first.kind) {
    case "not-found":
      return first;
    case "ready":
      // A UUID or a retired code moves to the course's code.
      if (first.course.code !== id) {
        return { kind: "moved", path: courseCanonicalPath(first.course) };
      }
      return {
        kind: "ready",
        noindex: false,
        path: courseCanonicalPath(first.course),
        markdown: withLocale("en", () =>
          courseMarkdown(first.course, first.subjects, first.view),
        ),
      };
  }
}
