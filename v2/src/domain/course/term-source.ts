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

/**
 * Which of a term's Registrar reports a source points into: the grade
 * report, or the Departmental Instructional Report enrollment counts come
 * from (opened inline at `/sources/pdf` and `/sources/dir`).
 */
export type CitedReport = "grades" | "instructional";

export const PDF_ARCHIVE_URL =
  "https://github.com/Madgrades/madgrades-pdf-archive";
export const COURSE_DATA_URL =
  "https://github.com/Madgrades/madgrades-course-data";
/** The Departmental Instructional Reports' folders in the two archives. */
export const DIR_PDF_ARCHIVE_URL = `${PDF_ARCHIVE_URL}/tree/main/dir`;
export const DIR_COURSE_DATA_URL = `${COURSE_DATA_URL}/tree/main/clean/dir`;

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

/**
 * Returns the same-origin inline PDF viewer path (`/sources/pdf/<term>.pdf` or
 * `/sources/pdf/<term>.pdf#page=<N>`; `/sources/dir/` for an Instructional
 * Report) so browsers open the registrar PDF inline
 * rather than downloading an `application/octet-stream` blob from
 * raw.githubusercontent.com.
 */
export function inlinePdfHref(
  source: Pick<TermSource, "termCode" | "pdfPageStart" | "pdfUrl">,
  report: CitedReport = "grades",
): string | undefined {
  if (source.pdfUrl === "") {
    return undefined;
  }
  if (Number.isInteger(source.termCode) && source.termCode > 0) {
    const path = `/sources/${report === "grades" ? "pdf" : "dir"}/${String(source.termCode)}.pdf`;
    if (Number.isInteger(source.pdfPageStart) && source.pdfPageStart > 0) {
      return `${path}#page=${String(source.pdfPageStart)}`;
    }
    return path;
  }
  return source.pdfUrl;
}

/**
 * Builds whole-term Registrar source provenance (full PDF report and cleaned
 * CSV file) for a graded semester page.
 */
export function termReportSource(termCode: number): TermSource {
  return {
    termCode,
    pdfPageStart: 0,
    pdfPageEnd: 0,
    cleanCsvLineStart: 0,
    cleanCsvLineEnd: 0,
    rawCsvLineStart: 0,
    rawCsvLineEnd: 0,
    pdfUrl: `https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/${String(termCode)}-grades.pdf`,
    cleanCsvUrl: `https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/${String(termCode)}.csv`,
    rawCsvUrl: "",
  };
}

/**
 * Ensures GitHub CSV blob URLs with line fragments include `plain=1` so GitHub
 * opens the plain-text view where `#L<start>-L<end>` highlights and scrolls to
 * the exact rows.
 */
export function plainCsvHref(url: string): string | undefined {
  if (url === "") {
    return undefined;
  }
  try {
    const parsed = new URL(url);
    if (
      parsed.hostname === "github.com" &&
      parsed.pathname.endsWith(".csv") &&
      parsed.hash.startsWith("#L") &&
      !parsed.searchParams.has("plain")
    ) {
      parsed.searchParams.set("plain", "1");
      return parsed.toString();
    }
  } catch {
    return url;
  }
  return url;
}
