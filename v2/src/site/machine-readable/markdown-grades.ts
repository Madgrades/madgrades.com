import type { GpaPoint } from "../../domain/course/course-view.ts";
import {
  gpaOf,
  gradedTotal,
  sharesOf,
  type Grades,
} from "../../domain/grades/grades.ts";
import {
  inlinePdfHref,
  plainCsvHref,
  type TermSource,
} from "../../domain/course/term-source.ts";
import { buildGpaMath } from "../../domain/grades/gpa-math.ts";
import type { Term } from "../../domain/terms/term.ts";
import { formatCount, formatGpa, formatPercent } from "../../i18n/format.ts";
import { canonicalUrl } from "./canonical-url.ts";

/** How many of the newest graded terms a markdown page lists. */
export const recentTermCount = 8;

/** Text for a table cell or link text: no pipes, brackets or line breaks. */
export function markdownText(text: string): string {
  return text.replace(/\s+/g, " ").replace(/([|[\]\\])/g, "\\$1");
}

/** A link to a page on madgrades.com. */
export function markdownLink(text: string, path: string): string {
  return `[${markdownText(text)}](${canonicalUrl(path)})`;
}

/** A markdown table from a header row and body rows. */
export function markdownTable(
  header: readonly string[],
  rows: readonly (readonly string[])[],
): string {
  const line = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;
  return [
    line(header),
    line(header.map((_, i) => (i === 0 ? "---" : "---:"))),
    ...rows.map(line),
  ].join("\n");
}

/** The opening every markdown page shares: where it is from, and the caveat. */
export function pageIntro(title: string, path: string): string {
  return [
    `# ${title}`,
    "",
    "UW-Madison grade data from Madgrades, compiled from the Office of the Registrar's public grade reports. Unofficial: not affiliated with or endorsed by UW-Madison.",
    "",
    `- Page: ${canonicalUrl(path)}`,
  ].join("\n");
}

/** The summary lines: GPA, students graded and the terms covered. */
export function gradeSummary(
  grades: Grades,
  range: { readonly first: Term; readonly last: Term } | undefined,
): string {
  if (grades.kind === "none") {
    return "- No A to F grades were reported.";
  }
  return [
    `- Average GPA: ${formatGpa(gpaOf(grades.counts))}`,
    `- Students graded A to F: ${formatCount(gradedTotal(grades.counts))}`,
    ...(range === undefined
      ? []
      : [`- Terms: ${range.first.label} to ${range.last.label}`]),
  ].join("\n");
}

/** The cumulative grade distribution as a table, or nothing without grades. */
export function gradeTable(grades: Grades): string {
  if (grades.kind === "none") {
    return "";
  }
  return [
    "## Cumulative grades",
    "",
    markdownTable(
      ["Grade", "Students", "Share"],
      sharesOf(grades.counts).map((s) => [
        s.grade,
        formatCount(s.count),
        formatPercent(s.share),
      ]),
    ),
  ].join("\n");
}

/** The newest graded terms, newest first, with each term's GPA. */
export function recentTerms(series: readonly GpaPoint[]): string {
  const graded = series
    .filter((p) => p.kind === "graded")
    .slice(-recentTermCount)
    .reverse();
  if (graded.length === 0) {
    return "";
  }
  return [
    "## Recent terms",
    "",
    markdownTable(
      ["Term", "GPA", "Students"],
      graded.map((p) => [
        p.term.label,
        formatGpa(gpaOf(p.counts)),
        formatCount(gradedTotal(p.counts)),
      ]),
    ),
  ].join("\n");
}

/**
 * The page's citation: the weighted GPA formula with its inputs, a link to
 * the page's Sources, and each summed term's Registrar PDF and CSV rows, so
 * a tool quoting the Markdown can cite the Registrar as the page does.
 */
export function sourcesSection(options: {
  readonly path: string;
  readonly grades: Grades;
  readonly series: readonly GpaPoint[];
  readonly sourceOf: (termCode: number) => TermSource | undefined;
}): string {
  const { grades, series, sourceOf } = options;
  if (grades.kind === "none") {
    return "";
  }
  const math = buildGpaMath(grades.counts);
  const formula = math.terms
    .map((term) => `${formatCount(term.count)} × ${term.weightLabel}`)
    .join(" + ");
  const rows = series
    .flatMap((point) => {
      const source =
        point.kind === "graded" ? sourceOf(point.term.code) : undefined;
      if (source === undefined) {
        return [];
      }
      const pdf = inlinePdfHref(source);
      return [
        [
          point.term.label,
          pdf === undefined ? "" : canonicalUrl(pdf),
          plainCsvHref(source.cleanCsvUrl) ?? "",
        ],
      ];
    })
    .reverse();
  return [
    "## Sources",
    "",
    `- Calculation: (${formula}) / ${formatCount(math.totalGraded)} = ${formatGpa(math.gpa)}`,
    `- Sources and calculation: ${canonicalUrl(`${options.path}#sources`)}`,
    ...(rows.length === 0
      ? []
      : ["", markdownTable(["Term", "Registrar PDF", "CSV rows"], rows)]),
  ].join("\n");
}

/** Joins a page's sections, leaving out empty ones. */
export function markdownDocument(sections: readonly string[]): string {
  return `${sections.filter((s) => s !== "").join("\n\n")}\n`;
}
