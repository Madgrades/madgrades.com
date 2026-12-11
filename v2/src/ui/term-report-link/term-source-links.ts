import type { TermReportRow } from "../../domain/course/data-issue-report.ts";
import { markup, type Markup } from "../markup/markup.ts";
import { termReportLinkMarkup } from "./term-report-link.ts";

/** One term row's links: its PDF page, its CSV rows and its report link. */
export interface TermSourceLinks {
  readonly pdfHref?: string | undefined;
  readonly pdfLabel: string;
  readonly csvHref?: string | undefined;
  readonly csvLabel: string;
  /** Puts the CSV link in parentheses after a PDF link, in this class. */
  readonly csvWrapClass?: string | undefined;
  readonly report?:
    | {
        readonly className: string;
        readonly row: TermReportRow;
        readonly label: string;
        readonly title: string;
      }
    | undefined;
}

const external = (href: string, label: string) =>
  markup`<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;

/** A term row's source links, as citation lists and the GPA table show them. */
export function termSourceLinksMarkup(links: TermSourceLinks): Markup {
  const { pdfHref, csvHref, csvWrapClass, report } = links;
  const csv =
    csvHref === undefined
      ? undefined
      : pdfHref !== undefined && csvWrapClass !== undefined
        ? markup`<span class="${csvWrapClass}">(${external(csvHref, links.csvLabel)})</span>`
        : external(csvHref, links.csvLabel);
  return markup`${pdfHref === undefined ? undefined : external(pdfHref, links.pdfLabel)}${csv}${report === undefined ? undefined : termReportLinkMarkup(report)}`;
}
