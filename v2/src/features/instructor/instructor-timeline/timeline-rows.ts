import type { Subject } from "../../../domain/course/course.ts";
import type { InstructorTimeline } from "../../../domain/instructor/instructor-timeline.ts";
import { coursePath } from "../../../domain/url/entity-path.ts";
import { queryString } from "../../../domain/url/url-params.ts";
import { t } from "../../../i18n/i18n.ts";
import { termName } from "../../../i18n/term-name.ts";
import { attr, markup, type Markup } from "../../../ui/markup/markup.ts";
import { subjectCodes } from "../../course/course-page/course-labels.ts";
import { instructorTimelineMessages as m } from "./instructor-timeline.messages.ts";

/**
 * The timeline's rows as one string (ui/markup): a busy instructor's grid
 * has thousands of cells. A course per row, a term per column; a taught
 * cell links to the course filtered to this instructor and term.
 */
export function timelineRowsMarkup(
  timeline: InstructorTimeline,
  instructorId: string,
  subjects: ReadonlyMap<string, Subject>,
): Markup {
  const notTaught = markup`<td class="cell empty"><span class="visually-hidden">${t(m.notTaught)}</span></td>`;
  return markup`${timeline.rows.map((row) => {
    const codes = subjectCodes(row.course.course, subjects);
    const primaryCode = codes[0] ?? row.course.course.number;
    const courseLabel =
      primaryCode === ""
        ? row.course.course.title
        : `${primaryCode}: ${row.course.course.title}`;
    const path = coursePath(row.course.course);
    const cells = timeline.terms.map((term) => {
      const cell = row.cells.get(term.code);
      if (cell === undefined) {
        return notTaught;
      }
      const label =
        cell.sectionCount > 1
          ? t(m.cellLabelSections, {
              course: courseLabel,
              term: termName(term),
              count: cell.sectionCount,
            })
          : t(m.cellLabel, { course: courseLabel, term: termName(term) });
      return markup`<td class="cell"><a class="taught" href="${path}${queryString({ instructorId, termCode: term.code })}"${attr("aria-label", label)}${attr("title", label)}><span class="mark" aria-hidden="true"></span></a></td>`;
    });
    return markup`<tr><th scope="row" class="course-col"><a class="course-link" href="${path}${queryString({ instructorId })}"><span class="course-code code">${primaryCode}</span><span class="course-title">${row.course.course.title}</span></a></th>${cells}</tr>`;
  })}`;
}
