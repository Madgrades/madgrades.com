import {
  buildTermReportMailto,
  type TermReportEntity,
} from "./data-issue-report.ts";
import {
  formatPdfPages,
  inlinePdfHref,
  plainCsvHref,
  type TermSource,
} from "./term-source.ts";

/** One term included in a chart, ready to match against Registrar provenance. */
export interface ChartTermEntry {
  readonly termCode: number;
  readonly termLabel: string;
  readonly gpa?: number | undefined;
}

/** Resolved citation row for one term in an expandable multi-term source list. */
export interface TermCitation {
  readonly termCode: number;
  readonly termLabel: string;
  readonly highlighted: boolean;
  readonly pdfHref?: string | undefined;
  readonly pdfPages?: string | undefined;
  readonly csvHref?: string | undefined;
  readonly reportHref?: string | undefined;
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
  readonly report?: TermReportEntity | undefined;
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
    const pdfHref = inlinePdfHref(source);
    const csvHref = plainCsvHref(source.cleanCsvUrl);
    if (pdfHref === undefined && csvHref === undefined) {
      continue;
    }
    seen.add(entry.termCode);
    citations.push({
      termCode: entry.termCode,
      termLabel: entry.termLabel,
      highlighted:
        options.selectedTermCode !== undefined &&
        entry.termCode === options.selectedTermCode,
      pdfHref,
      pdfPages: pdfHref === undefined ? undefined : formatPdfPages(source),
      csvHref,
      reportHref:
        options.report === undefined
          ? undefined
          : buildTermReportMailto({
              ...options.report,
              termLabel: entry.termLabel,
              gpa: entry.gpa,
              termSource: source,
            }),
    });
  }

  citations.sort((a, b) => b.termCode - a.termCode);
  return citations;
}
