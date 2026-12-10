import {
  formatPdfPages,
  inlinePdfHref,
  plainCsvHref,
  type TermSource,
} from "./term-source.ts";

export const REPORT_EMAIL = "hello@madgrades.com";
export const EXTRACTOR_ISSUES_URL =
  "https://github.com/Madgrades/madgrades-extractor/issues/new";
export const SITE_ORIGIN = "https://madgrades.com";

/** Page and provenance context pre-filled into a data issue report. */
export interface DataIssueContext {
  readonly entityKind: "course" | "subject" | "instructor" | "term";
  readonly entityName: string;
  readonly entityCode: string;
  /** Path and optional query string on madgrades.com, starting with "/". */
  readonly pagePath: string;
  readonly instructorFilter?: string | undefined;
  readonly termFilter?: string | undefined;
  readonly termSource?: TermSource | undefined;
}

/** Shared course identity used to pre-fill per-term data issue reports. */
export interface TermReportEntity {
  readonly entityName: string;
  readonly entityCode: string;
  /** Path and optional query string on madgrades.com, starting with "/". */
  readonly pagePath: string;
}

/** Context for a compact per-term `mailto:` data issue report link. */
export interface TermReportContext extends TermReportEntity {
  readonly termLabel: string;
  readonly gpa?: number | undefined;
  readonly termSource: TermSource;
}

export interface DataIssueLinks {
  readonly mailtoUrl: string;
  readonly githubUrl: string;
}

function formatLineRange(start: number, end: number): string | undefined {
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
export function buildTermReportMailto(context: TermReportContext): string {
  const subject = `Data issue: ${context.entityName} (${context.termLabel})`;
  const lines: string[] = [
    `Course: ${context.entityName} (${context.entityCode})`,
    `Page: ${SITE_ORIGIN}${context.pagePath}`,
    `Term: ${context.termLabel}`,
  ];

  if (context.gpa !== undefined && Number.isFinite(context.gpa)) {
    lines.push(`GPA: ${context.gpa.toFixed(2)}`);
  }

  const source = context.termSource;
  const pdfPath = inlinePdfHref(source);
  if (pdfPath !== undefined) {
    const pdfFullUrl = pdfPath.startsWith("/")
      ? `${SITE_ORIGIN}${pdfPath}`
      : pdfPath;
    const pages = formatPdfPages(source);
    lines.push(
      pages === undefined
        ? `PDF: ${pdfFullUrl}`
        : `PDF (${pages}): ${pdfFullUrl}`,
    );
  }

  const cleanCsv = plainCsvHref(source.cleanCsvUrl);
  if (cleanCsv !== undefined) {
    const cleanLines = formatLineRange(
      source.cleanCsvLineStart,
      source.cleanCsvLineEnd,
    );
    lines.push(
      cleanLines === undefined
        ? `CSV: ${cleanCsv}`
        : `CSV (${cleanLines}): ${cleanCsv}`,
    );
  }

  lines.push("", "What looks wrong:", "");
  const body = lines.join("\n");
  return `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
