import {
  termCitationId,
  type TermCitation,
} from "../../domain/course/term-citations.ts";
import type { CitedReport } from "../../domain/course/term-source.ts";
import { gpaEquationHtml } from "../../domain/grades/gpa-equation.ts";
import { buildGpaMath } from "../../domain/grades/gpa-math.ts";
import { t } from "../../i18n/i18n.ts";
import { termFootnoteMark } from "../../domain/share/footnote-mark.ts";
import { serverEquationText } from "../gpa-equation/server-equation-text.ts";
import { attr, Markup, markup } from "../markup/markup.ts";
import { termSourceLinksMarkup } from "../term-report-link/term-source-links.ts";
import { sourceAttributionMessages as m } from "./source-attribution.messages.ts";

/**
 * A list of per-term citations as one string (ui/markup), since a course
 * page shows three lists of up to 60 terms. `"card"` is a chart card's
 * list: the selected term is marked and a CSV link after a PDF link is in
 * parentheses. `"sources"` is the page's "Sources & calculation" list.
 * With `idPrefix`, each row gets an id (`termCitationId`) a chart's GPA
 * links to, and a row with counts shows how its GPA is calculated.
 * `report` names the PDF each row links: the grade report, or the
 * Departmental Instructional Report enrollment counts come from.
 */
export function citationRowsMarkup(
  citations: readonly TermCitation[],
  style: "card" | "sources",
  idPrefix?: string,
  report: CitedReport = "grades",
): Markup {
  const card = style === "card";
  const selectedLabel = t(m.selectedTerm);
  const csvLabel = t(m.csv);
  const reportTitle = t(m.reportIssue);
  // A row a table GPA's § links to is that GPA's footnote: focusable, it
  // starts with the same mark, then names its term. Built once per list.
  const mark =
    idPrefix === undefined
      ? undefined
      : markup`<span class="citation-mark" data-footnote-mark>${termFootnoteMark}</span> `;
  const footnote =
    idPrefix === undefined ? undefined : markup` data-footnote tabindex="-1"`;
  return markup`${citations.map((citation) => {
    const marked = card && citation.highlighted;
    const term = markup`<span class="citation-term">${mark}${citation.termLabel}</span>`;
    const links = termSourceLinksMarkup({
      pdfHref: citation.pdfHref,
      pdfLabel:
        report === "instructional"
          ? citation.pdfPages === undefined
            ? t(m.rowInstructionalPdf)
            : t(m.rowInstructionalPdfWithPages, { pages: citation.pdfPages })
          : citation.pdfPages === undefined
            ? t(m.rowPdf)
            : t(m.rowPdfWithPages, { pages: citation.pdfPages }),
      csvHref: citation.csvHref,
      csvLabel,
      csvWrapClass: card ? "citation-csv-wrap" : undefined,
      report:
        citation.report === undefined
          ? undefined
          : {
              className: "citation-report-btn",
              row: citation.report,
              label: t(m.rowReportAria, { term: citation.termLabel }),
              title: reportTitle,
            },
    });
    const termCell = card
      ? markup`<span class="citation-term-wrap">${term}${marked ? markup`<span class="citation-selected">${selectedLabel}</span>` : undefined}</span>`
      : term;
    const id =
      idPrefix === undefined
        ? undefined
        : termCitationId(idPrefix, citation.termCode);
    const gpa =
      id === undefined || citation.counts === undefined
        ? undefined
        : markup`<span class="citation-gpa">${new Markup(gpaEquationHtml(buildGpaMath(citation.counts), "inline", serverEquationText))}</span>`;
    return markup`<li${attr("id", id)} class="citation-row${marked ? " highlighted" : ""}"${attr("aria-current", marked ? "true" : undefined)}${footnote}>${termCell}<span class="citation-links">${links}</span>${gpa}</li>`;
  })}`;
}
