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
  /**
   * The API's slug for it, such as "core-gened/social-and-behavioral-science",
   * which names its list of courses; never computed here.
   */
  readonly slug: string | undefined;
}

/**
 * A catalog designation as a list of courses: every course whose Course
 * Designation line in the newest Guide has it, such as Core GenEd: Social &
 * Behavioral Science.
 */
export interface DesignationList {
  /** The API's slug, which `/search?designation=` takes. */
  readonly slug: string;
  /** Its category as the Guide prints it, such as "Core GenEd". */
  readonly category: string;
  /** Its value as the Guide prints it, such as "Social & Behavioral Science". */
  readonly value: string;
  /** How many courses the newest Guide gives it. */
  readonly courseCount: number;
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

/**
 * The PDF of the Guide's course catalog in use now, which the lists of
 * courses by designation come from.
 */
export const currentGuidePdfUrl = "https://guide.wisc.edu/pdf/courses.pdf";

/** The Guide's PDF, opened at the page that prints the line when known. */
export function guidePdfHref(line: CatalogDesignations): string {
  return line.page === undefined
    ? line.url
    : `${line.url}#page=${String(line.page)}`;
}
