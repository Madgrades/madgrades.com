import { termReportMailto } from "../../domain/course/data-issue-report.ts";
import { reportEntityFrom } from "./report-entity-attributes.ts";

/**
 * Points a clicked report link at its full pre-filled mailto, built from its
 * data attributes, its row's PDF and CSV links and the page's entity.
 */
export function fillTermReport(event: Event): void {
  const target = event.target;
  const link =
    target instanceof Element
      ? target.closest<HTMLAnchorElement>("a[data-term-report]")
      : null;
  const entity = link === null ? undefined : reportEntityFrom(link);
  if (link === null || entity === undefined) {
    return;
  }
  const row = link.closest("li, tr") ?? link.parentElement;
  const href = (selector: string) =>
    row?.querySelector(selector)?.getAttribute("href") ?? undefined;
  const { termReport = "", gpa, pages, lines } = link.dataset;
  link.href = termReportMailto(entity, {
    termLabel: termReport,
    gpa,
    pdfHref: href('a[href*=".pdf"]'),
    pdfPages: pages,
    csvHref: href('a[href*=".csv"]'),
    csvLines: lines,
  });
}
