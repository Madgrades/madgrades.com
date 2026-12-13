import type { GradeCounts } from "../grades/grades.ts";
import { formatLineRange, type TermReportRow } from "./data-issue-report.ts";
import {
  formatPdfPages,
  inlinePdfHref,
  plainCsvHref,
  type CitedReport,
  type TermSource,
} from "./term-source.ts";

/** One term included in a chart, ready to match against Registrar provenance. */
export interface ChartTermEntry {
  readonly termCode: number;
  readonly termLabel: string;
  readonly gpa?: number | undefined;
  /** The A to F counts behind `gpa`, shown beside the term's sources. */
  readonly counts?: GradeCounts | undefined;
}

/** Resolved citation row for one term in an expandable multi-term source list. */
export interface TermCitation {
  readonly termCode: number;
  readonly termLabel: string;
  readonly highlighted: boolean;
  readonly pdfHref?: string | undefined;
  readonly pdfPages?: string | undefined;
  readonly csvHref?: string | undefined;
  /** The row's report details, when the page offers per-term reports. */
  readonly report?: TermReportRow | undefined;
  /** The A to F counts behind the term's GPA in the chart, when it shows one. */
  readonly counts?: GradeCounts | undefined;
}

/** The in-page id of a term's row in a citation list, such as `gpa-term-1264`. */
export function termCitationId(prefix: string, termCode: number): string {
  return `${prefix}-${String(termCode)}`;
}

/**
 * Builds newest-first per-term citations for all terms included in a chart that
 * have PDF or CSV provenance. Deduplicates by term code and marks an active
 * highlighted term (for example on GPA by term when a semester is filtered).
 */
export function buildTermCitations(options: {
  readonly terms: readonly ChartTermEntry[];
  readonly sources: ReadonlyMap<number, TermSource>;
  readonly selectedTermCode?: number | undefined;
  /** Whether rows get a "Report a data issue" link. */
  readonly reportable?: boolean | undefined;
  /** Which report the sources point into; the grade report by default. */
  readonly report?: CitedReport | undefined;
}): readonly TermCitation[] {
  const seen = new Set<number>();
  const citations: TermCitation[] = [];

  for (const entry of options.terms) {
    if (seen.has(entry.termCode)) {
      continue;
    }
    const source = options.sources.get(entry.termCode);
    if (source === undefined) {
      continue;
    }
    const pdfHref = inlinePdfHref(source, options.report);
    const csvHref = plainCsvHref(source.cleanCsvUrl);
    if (pdfHref === undefined && csvHref === undefined) {
      continue;
    }
    seen.add(entry.termCode);
    const pdfPages = pdfHref === undefined ? undefined : formatPdfPages(source);
    citations.push({
      termCode: entry.termCode,
      termLabel: entry.termLabel,
      highlighted:
        options.selectedTermCode !== undefined &&
        entry.termCode === options.selectedTermCode,
      pdfHref,
      pdfPages,
      csvHref,
      report:
        options.reportable === true
          ? termReportRow(entry, source, { pdfHref, pdfPages, csvHref })
          : undefined,
      counts: entry.counts,
    });
  }

  citations.sort((a, b) => b.termCode - a.termCode);
  return citations;
}

/** A term row's report details from its provenance and the links it shows. */
export function termReportRow(
  entry: ChartTermEntry,
  source: TermSource,
  links: Pick<TermReportRow, "pdfHref" | "pdfPages" | "csvHref">,
): TermReportRow {
  return {
    termLabel: entry.termLabel,
    // Written into the English report email for maintainers, not shown on
    // the page, so it keeps one fixed format in every language.
    gpa:
      entry.gpa !== undefined && Number.isFinite(entry.gpa)
        ? entry.gpa.toFixed(2)
        : undefined,
    ...links,
    csvLines:
      links.csvHref === undefined
        ? undefined
        : formatLineRange(source.cleanCsvLineStart, source.cleanCsvLineEnd),
  };
}
