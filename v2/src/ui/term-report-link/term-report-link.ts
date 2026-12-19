import {
  TERM_REPORT_FALLBACK_MAILTO,
  type TermReportRow,
} from "../../domain/course/data-issue-report.ts";
import { attr, markup, type Markup } from "../markup/markup.ts";
import "./term-report-flag.css";

/**
 * A term row's "Report a data issue" link. The row's details ride as data
 * attributes and the page's entity as `data-report-*` on an ancestor
 * (`reportEntityAttributes`); `term-report-script.astro` builds the full
 * pre-filled mailto on click, so a page with hundreds of rows doesn't carry
 * a 1 KB link for each. Its flag is drawn by `term-report-flag.css`, not an
 * element in each row, and `aria-label` names it.
 */
export function termReportLinkMarkup(link: {
  readonly className: string;
  readonly row: TermReportRow;
  readonly label: string;
  readonly title: string;
}): Markup {
  const { row } = link;
  return markup`<a class="${link.className}" href="${TERM_REPORT_FALLBACK_MAILTO}" data-term-report="${row.termLabel}"${attr("data-gpa", row.gpa)}${attr("data-pages", row.pdfPages)}${attr("data-lines", row.csvLines)} aria-label="${link.label}" title="${link.title}"></a>`;
}
