import { termReportSource } from "../../domain/course/term-source.ts";
import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Subject } from "../../domain/course/course.ts";
import { gpaOf } from "../../domain/grades/grades.ts";
import type { InstructorView } from "../../domain/instructor/instructor-view.ts";
import { formatGpa } from "../../i18n/format.ts";
import { withLocale } from "../../i18n/i18n.ts";
import {
  gradeSummary,
  gradeTable,
  markdownDocument,
  markdownLink,
  markdownTable,
  markdownText,
  pageIntro,
  recentTerms,
  sourcesSection,
} from "../../site/machine-readable/markdown-grades.ts";
import type { MarkdownPage } from "../../site/machine-readable/markdown-response.ts";
import {
  coursePath,
  instructorCanonicalPath,
} from "../../domain/url/entity-path.ts";
import { subjectCodes } from "../course/course-page/course-labels.ts";
import { gradedTermSpan } from "./instructor-page/instructor-timeframe.ts";

/** How many courses the markdown lists, the latest taught first. */
export const courseLimit = 30;

/** The instructor page as markdown, in English. */
export function instructorMarkdown(
  view: InstructorView,
  subjects: ReadonlyMap<string, Subject>,
): string {
  const courses = view.courses.slice(0, courseLimit);
  const more = view.courses.length - courses.length;
  return markdownDocument([
    [
      pageIntro(view.instructor.name, instructorCanonicalPath(view.instructor)),
      gradeSummary(view.grades, gradedTermSpan(view.gpaSeries) ?? view.range),
    ].join("\n"),
    gradeTable(view.grades),
    recentTerms(view.gpaSeries),
    courses.length === 0
      ? ""
      : [
          "## Courses",
          "",
          markdownTable(
            ["Course", "Title", "GPA", "Years"],
            courses.map((c) => [
              markdownLink(
                subjectCodes(c.course, subjects).join(", "),
                coursePath(c.course),
              ),
              markdownText(c.course.title),
              c.grades.kind === "graded"
                ? formatGpa(gpaOf(c.grades.counts))
                : "",
              `${String(c.years.first)}-${String(c.years.last)}`,
            ]),
          ),
          ...(more > 0 ? ["", `${String(more)} more on the page.`] : []),
        ].join("\n"),
    sourcesSection({
      path: instructorCanonicalPath(view.instructor),
      grades: view.grades,
      series: view.gpaSeries,
      sourceOf: termReportSource,
    }),
  ]);
}

/** Loads an instructor's markdown page: one call, as the HTML page makes. */
export async function loadInstructorMarkdown(
  api: VisitorApi,
  id: string,
): Promise<MarkdownPage> {
  const [view, subjects] = await Promise.all([
    api.instructorPage(id),
    api.subjects(),
  ]);
  if (view === undefined) {
    return { kind: "not-found" };
  }
  // An employee ID moves to the instructor's code.
  if (view.instructor.code !== id) {
    return { kind: "moved", path: instructorCanonicalPath(view.instructor) };
  }
  return {
    kind: "ready",
    noindex: true,
    path: instructorCanonicalPath(view.instructor),
    markdown: withLocale("en", () => instructorMarkdown(view, subjects)),
  };
}
