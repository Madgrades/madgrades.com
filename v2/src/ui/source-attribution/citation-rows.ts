import type { TermCitation } from "../../domain/course/term-citations.ts";
import { t } from "../../i18n/i18n.ts";
import { attr, markup, type Markup } from "../markup/markup.ts";
import { termSourceLinksMarkup } from "../term-report-link/term-source-links.ts";
import { sourceAttributionMessages as m } from "./source-attribution.messages.ts";

/**
 * A list of per-term citations as one string (ui/markup), since a course
 * page shows three lists of up to 60 terms. `"card"` is a chart card's
 * list: the selected term is marked and a CSV link after a PDF link is in
 * parentheses. `"sources"` is the page's "Sources & calculation" list.
 */
export function citationRowsMarkup(
  citations: readonly TermCitation[],
  style: "card" | "sources",
): Markup {
  const card = style === "card";
  const selectedLabel = t(m.selectedTerm);
  const csvLabel = t(m.csv);
  const reportTitle = t(m.reportIssue);
  return markup`${citations.map((citation) => {
    const marked = card && citation.highlighted;
    const term = markup`<span class="citation-term">${citation.termLabel}</span>`;
    const links = termSourceLinksMarkup({
      pdfHref: citation.pdfHref,
      pdfLabel:
        citation.pdfPages === undefined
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
    return markup`<li class="citation-row${marked ? " highlighted" : ""}"${attr("aria-current", marked ? "true" : undefined)}>${termCell}<span class="citation-links">${links}</span></li>`;
  })}`;
}
