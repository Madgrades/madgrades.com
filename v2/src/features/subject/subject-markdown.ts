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
} from "../../site/machine-readable/markdown-grades.ts";
import type { MarkdownPage } from "../../site/machine-readable/markdown-response.ts";
import { coursePath } from "../course/course-markdown.ts";
import { subjectCodes } from "../course/course-page/course-labels.ts";
import { subjectPageRequest, subjectQueryFromUrl } from "./subject-query.ts";

/** A subject's path. */
export function subjectPath(code: string): string {
  return `/subjects/${encodeURIComponent(code)}`;
}

/** The subject page as markdown, in English: its first page of courses. */
export function subjectMarkdown(
  view: SubjectView,
  subjects: ReadonlyMap<string, Subject>,
): string {
  const { subject, courses } = view;
  const path = subjectPath(subject.code);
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
              markdownLink(
                subjectCodes(c, subjects).join(", "),
                coursePath(c.id),
              ),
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
  ]);
}

/** Loads a subject's markdown page: one call, as the HTML page makes. */
export async function loadSubjectMarkdown(
  api: VisitorApi,
  code: string,
): Promise<MarkdownPage> {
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
    path: subjectPath(view.subject.code),
    markdown: withLocale("en", () => subjectMarkdown(view, subjects)),
  };
}
