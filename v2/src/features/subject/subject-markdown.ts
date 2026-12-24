import { termReportSource } from "../../domain/course/term-source.ts";
import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Subject } from "../../domain/course/course.ts";
import type { SubjectView } from "../../domain/subject/subject-view.ts";
import { formatCount, formatGpa } from "../../i18n/format.ts";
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
import { coursePath, subjectPath } from "../../domain/url/entity-path.ts";
import { subjectCode } from "../../domain/url/url-params.ts";
import { subjectCodes } from "../course/course-page/course-labels.ts";
import { subjectPageRequest, subjectQueryFromUrl } from "./subject-query.ts";

/** The subject page as markdown, in English: its first page of courses. */
export function subjectMarkdown(
  view: SubjectView,
  subjects: ReadonlyMap<string, Subject>,
): string {
  const { subject, courses } = view;
  const path = subjectPath(subject);
  return markdownDocument([
    [
      pageIntro(`${subject.name} (${subject.abbreviation})`, path),
      `- Subject code: ${subject.code}`,
      gradeSummary(view.grades, view.range),
    ].join("\n"),
    gradeTable(view.grades),
    recentTerms(view.gpaSeries),
    courses.items.length === 0
      ? ""
      : [
          "## Courses",
          "",
          markdownTable(
            ["Course", "Title", "GPA", "Students"],
            courses.items.map((c) => [
              markdownLink(subjectCodes(c, subjects).join(", "), coursePath(c)),
              markdownText(c.title),
              c.gpa === undefined ? "" : formatGpa(c.gpa),
              formatCount(c.graded),
            ]),
          ),
          ...(courses.total > courses.items.length
            ? [
                "",
                `${formatCount(courses.total)} courses in all; the page lists them in pages.`,
              ]
            : []),
        ].join("\n"),
    sourcesSection({
      path,
      grades: view.grades,
      series: view.gpaSeries,
      sourceOf: termReportSource,
    }),
  ]);
}

/** Loads a subject's markdown page: one call, as the HTML page makes. */
export async function loadSubjectMarkdown(
  api: VisitorApi,
  rawCode: string,
): Promise<MarkdownPage> {
  const code = subjectCode(rawCode);
  if (code === undefined) {
    return { kind: "not-found" };
  }
  const [view, subjects] = await Promise.all([
    api.subjectPage(
      code,
      subjectPageRequest(subjectQueryFromUrl(new URLSearchParams())),
    ),
    api.subjects(),
  ]);
  if (view === undefined) {
    return { kind: "not-found" };
  }
  return {
    kind: "ready",
    noindex: false,
    path: subjectPath(view.subject),
    markdown: withLocale("en", () => subjectMarkdown(view, subjects)),
  };
}
