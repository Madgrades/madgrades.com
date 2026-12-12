import { formatPdfPages, type TermSource } from "./term-source.ts";

export const REPORT_EMAIL = "hello@madgrades.com";
export const EXTRACTOR_ISSUES_URL =
  "https://github.com/Madgrades/madgrades-extractor/issues/new";
export const SITE_ORIGIN = "https://madgrades.com";

/** Page and provenance context pre-filled into a data issue report. */
export interface DataIssueContext {
  readonly entityKind: "course" | "subject" | "instructor" | "term" | "major";
  readonly entityName: string;
  readonly entityCode: string;
  /** Path and optional query string on madgrades.com, starting with "/". */
  readonly pagePath: string;
  readonly instructorFilter?: string | undefined;
  readonly termFilter?: string | undefined;
  readonly termSource?: TermSource | undefined;
  /** Sources the report is about other than a grade report, such as a Guide page. */
  readonly cited?:
    readonly { readonly label: string; readonly url: string }[] | undefined;
}

/** Shared course identity used to pre-fill per-term data issue reports. */
export interface TermReportEntity {
  readonly entityName: string;
  readonly entityCode: string;
  /** Path and optional query string on madgrades.com, starting with "/". */
  readonly pagePath: string;
}

/**
 * One term row's report details. The server renders them as data attributes
 * and the browser builds the `mailto:` on click (`ui/term-report-link`), so a
 * page with hundreds of rows carries a few bytes each instead of a 1 KB link.
 */
export interface TermReportRow {
  readonly termLabel: string;
  /** The row's GPA with two decimals, such as "3.31". */
  readonly gpa?: string | undefined;
  /** The row's PDF link, same-origin path or absolute. */
  readonly pdfHref?: string | undefined;
  /** "p. 110" or "pp. 110–111". */
  readonly pdfPages?: string | undefined;
  /** The row's plain-text CSV link. */
  readonly csvHref?: string | undefined;
  /** "L421-L424". */
  readonly csvLines?: string | undefined;
}

/** The mailto a row's report link opens when there is no script to fill it. */
export const TERM_REPORT_FALLBACK_MAILTO = `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent("Data issue")}`;

export interface DataIssueLinks {
  readonly mailtoUrl: string;
  readonly githubUrl: string;
}

export function formatLineRange(
  start: number,
  end: number,
): string | undefined {
  if (!Number.isInteger(start) || start <= 0) {
    return undefined;
  }
  if (!Number.isInteger(end) || end <= start) {
    return `L${start}`;
  }
  return `L${start}-L${end}`;
}

/** Builds pre-filled email and GitHub issue links for reporting a data issue. */
export function buildDataIssueLinks(context: DataIssueContext): DataIssueLinks {
  const subject = `Data issue: ${context.entityName}`;
  const lines: string[] = [
    `Entity: ${context.entityName} (${context.entityKind} ${context.entityCode})`,
    `Page: ${SITE_ORIGIN}${context.pagePath}`,
  ];

  if (context.termFilter !== undefined && context.termFilter !== "") {
    lines.push(`Semester: ${context.termFilter}`);
  }
  if (
    context.instructorFilter !== undefined &&
    context.instructorFilter !== ""
  ) {
    lines.push(`Instructor: ${context.instructorFilter}`);
  }

  const source = context.termSource;
  if (source !== undefined) {
    const pages = formatPdfPages(source);
    if (source.pdfUrl !== "") {
      lines.push(
        pages === undefined
          ? `PDF: ${source.pdfUrl}`
          : `PDF (${pages}): ${source.pdfUrl}`,
      );
    }
    const cleanLines = formatLineRange(
      source.cleanCsvLineStart,
      source.cleanCsvLineEnd,
    );
    if (source.cleanCsvUrl !== "") {
      lines.push(
        cleanLines === undefined
          ? `CSV: ${source.cleanCsvUrl}`
          : `CSV (${cleanLines}): ${source.cleanCsvUrl}`,
      );
    }
    const rawLines = formatLineRange(
      source.rawCsvLineStart,
      source.rawCsvLineEnd,
    );
    if (source.rawCsvUrl !== "") {
      lines.push(
        rawLines === undefined
          ? `Raw CSV: ${source.rawCsvUrl}`
          : `Raw CSV (${rawLines}): ${source.rawCsvUrl}`,
      );
    }
  }

  for (const cited of context.cited ?? []) {
    lines.push(`${cited.label}: ${cited.url}`);
  }

  lines.push("", "What looks wrong:", "");
  const body = lines.join("\n");

  const mailtoUrl = `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const githubParams = new URLSearchParams({ title: subject, body });
  const githubUrl = `${EXTRACTOR_ISSUES_URL}?${githubParams.toString()}`;

  return { mailtoUrl, githubUrl };
}

/**
 * Builds a pre-filled `mailto:` link for reporting a data issue on one term row
 * (in the expandable multi-term citations list or the GPA by term table).
 */
export function termReportMailto(
  entity: TermReportEntity,
  row: TermReportRow,
): string {
  const subject = `Data issue: ${entity.entityName} (${row.termLabel})`;
  const lines: string[] = [
    `Course: ${entity.entityName} (${entity.entityCode})`,
    `Page: ${SITE_ORIGIN}${entity.pagePath}`,
    `Term: ${row.termLabel}`,
  ];
  if (row.gpa !== undefined) {
    lines.push(`GPA: ${row.gpa}`);
  }
  if (row.pdfHref !== undefined) {
    const pdfFullUrl = row.pdfHref.startsWith("/")
      ? `${SITE_ORIGIN}${row.pdfHref}`
      : row.pdfHref;
    lines.push(
      row.pdfPages === undefined
        ? `PDF: ${pdfFullUrl}`
        : `PDF (${row.pdfPages}): ${pdfFullUrl}`,
    );
  }
  if (row.csvHref !== undefined) {
    lines.push(
      row.csvLines === undefined
        ? `CSV: ${row.csvHref}`
        : `CSV (${row.csvLines}): ${row.csvHref}`,
    );
  }
  lines.push("", "What looks wrong:", "");
  const body = lines.join("\n");
  return `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
