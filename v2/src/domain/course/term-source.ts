/**
 * Provenance pointers linking one course's term grades back to the Registrar
 * PDF archive and cleaned/raw CSV rows in Madgrades' data repositories.
 */
export interface TermSource {
  readonly termCode: number;
  readonly pdfPageStart: number;
  readonly pdfPageEnd: number;
  readonly cleanCsvLineStart: number;
  readonly cleanCsvLineEnd: number;
  readonly rawCsvLineStart: number;
  readonly rawCsvLineEnd: number;
  readonly pdfUrl: string;
  readonly cleanCsvUrl: string;
  readonly rawCsvUrl: string;
}

export const PDF_ARCHIVE_URL =
  "https://github.com/Madgrades/madgrades-pdf-archive";
export const COURSE_DATA_URL =
  "https://github.com/Madgrades/madgrades-course-data";

/**
 * Formats a PDF page range as "p. 110" for a single page or "pp. 110–111"
 * when a course spans multiple pages. Returns undefined when no valid page
 * number is recorded.
 */
export function formatPdfPages(
  source: Pick<TermSource, "pdfPageStart" | "pdfPageEnd">,
): string | undefined {
  if (!Number.isInteger(source.pdfPageStart) || source.pdfPageStart <= 0) {
    return undefined;
  }
  if (
    !Number.isInteger(source.pdfPageEnd) ||
    source.pdfPageEnd <= source.pdfPageStart
  ) {
    return `p. ${source.pdfPageStart}`;
  }
  return `pp. ${source.pdfPageStart}\u2013${source.pdfPageEnd}`;
}

/** Indexes term provenance entries by UW term code for O(1) table lookup. */
export function termSourceMap(
  sources: readonly TermSource[] | undefined,
): ReadonlyMap<number, TermSource> {
  const map = new Map<number, TermSource>();
  if (sources === undefined) {
    return map;
  }
  for (const source of sources) {
    if (Number.isInteger(source.termCode) && source.termCode > 0) {
      map.set(source.termCode, source);
    }
  }
  return map;
}

/** Finds provenance for a selected term code, or undefined when absent. */
export function findTermSource(
  sources: readonly TermSource[] | undefined,
  termCode: number | undefined,
): TermSource | undefined {
  if (sources === undefined || termCode === undefined) {
    return undefined;
  }
  return sources.find((source) => source.termCode === termCode);
}
