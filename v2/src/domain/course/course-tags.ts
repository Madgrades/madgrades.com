// The facts the Labs course tags show: a course's place on UW's yearly list
// of its 100 largest courses, and the labels on its Course Designation line in
// the newest Guide, each as the API's course page method gives it.

/** A course's place on DAPIR's yearly list of UW's 100 largest courses. */
export interface EnrollmentRank {
  /** The rank, from 1 for the largest course. */
  readonly rank: number;
  /** Students enrolled on the 10th day of class, fall and spring together. */
  readonly students: number;
  /** The academic year, such as "2025-26". */
  readonly academicYear: string;
  /** DAPIR's workbook with the list. */
  readonly url: string;
  /** Madgrades' archived copy of the workbook. */
  readonly archiveUrl: string;
}

/** One label of a course's Course Designation line, as the Guide prints it. */
export interface CatalogDesignation {
  /** Its category, such as "Breadth", "Level" or "Comm QR". */
  readonly category: string;
  /** The label, such as "Humanities" or "Quantitative Reasoning A". */
  readonly value: string;
  /** Whether it holds for some sections only. */
  readonly someSections: boolean;
}

/** A course's Course Designation line in the newest Guide. */
export interface CatalogDesignations {
  /** The labels, in printed order; never empty. */
  readonly designations: readonly CatalogDesignation[];
  /** The course as the Guide lists it, such as "COMP SCI/E C E 252". */
  readonly catalogCode: string;
  /** The Guide's academic year, such as "2026-27". */
  readonly academicYear: string;
  /** The Guide's PDF that prints the line. */
  readonly url: string;
  /** Madgrades' archived copy of the PDF. */
  readonly archiveUrl: string;
  /** The PDF's page that prints the line, from 1, when known. */
  readonly page: number | undefined;
}

/**
 * How a tag reads: the printed label behind a short plain prefix where the
 * label alone would be unclear ("Humanities" is a breadth, "Advanced" a
 * level), a plain name for the Guide's L&S credit line, or the label as
 * printed, which already says what it is ("Quantitative Reasoning A").
 */
export type DesignationTag =
  | {
      readonly kind: "prefixed";
      readonly prefix: "breadth" | "level" | "genEd";
      readonly value: string;
      readonly someSections: boolean;
    }
  | { readonly kind: "lsCredit"; readonly someSections: boolean }
  | {
      readonly kind: "printed";
      readonly text: string;
      readonly someSections: boolean;
    };

const prefixes: Readonly<Record<string, "breadth" | "level" | "genEd">> = {
  Breadth: "breadth",
  Level: "level",
  // The Core General Education areas of the 2026-27 Guide.
  "Core GenEd": "genEd",
};

/** The tag for one printed label. */
export function designationTag(
  designation: CatalogDesignation,
): DesignationTag {
  const { category, value, someSections } = designation;
  const prefix = prefixes[category];
  if (prefix !== undefined) {
    return { kind: "prefixed", prefix, value, someSections };
  }
  if (category === "L&S Credit") {
    return { kind: "lsCredit", someSections };
  }
  return { kind: "printed", text: value, someSections };
}

/** An academic year such as "2025-26" as people write it: "2025–26". */
export function academicYearLabel(academicYear: string): string {
  return academicYear.replace("-", "–");
}

/** The Guide's search for the course, which lands on its official entry. */
export function guideCourseUrl(catalogCode: string): string {
  return `https://guide.wisc.edu/search/?P=${encodeURIComponent(catalogCode)}`;
}

/** The Registrar's page on the Degree Audit Reporting System. */
export const darsUrl = "https://registrar.wisc.edu/dars/";

/** The Guide's PDF, opened at the page that prints the line when known. */
export function guidePdfHref(line: CatalogDesignations): string {
  return line.page === undefined
    ? line.url
    : `${line.url}#page=${String(line.page)}`;
}
