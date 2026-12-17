// The facts the Labs course tags show: a course's place on UW's yearly list
// of its 100 largest courses, and the labels on its Course Designation line in
// the newest Guide, each as the API's course page method gives it.

import { guideArchiveHref } from "./guide-archive.ts";

/** A course's place on DAPIR's yearly list of UW's 100 largest courses. */
export interface EnrollmentRank {
  /** The rank, from 1 for the largest course. */
  readonly rank: number;
  /** Whether another course shares the rank: DAPIR gives ties one number. */
  readonly tied: boolean;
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

/** The plain word for each Course Designation category a page shows. */
export type DesignationLabelKey =
  | "genEd"
  | "breadth"
  | "level"
  | "lsCredit"
  | "communication"
  | "quantitativeReasoning"
  | "ethnicStudies"
  | "language"
  | "honors"
  | "graduate"
  | "workplace";

/**
 * Those words in the page's language, plus the L&S credit designation's
 * value, which the catalog prints as a name rather than a sentence.
 */
export type DesignationTexts = Readonly<
  Record<DesignationLabelKey | "lsCreditValue", string>
>;

const labelKeys: Readonly<Record<string, DesignationLabelKey | undefined>> = {
  "Core GenEd": "genEd",
  Breadth: "breadth",
  Level: "level",
  "L&S Credit": "lsCredit",
  "Ethnic St": "ethnicStudies",
  "Frgn Lang": "language",
  Honors: "honors",
  "Grad 50%": "graduate",
  Workplace: "workplace",
};

/**
 * A designation's plain label and value, as a course page's row shows them:
 * "Gen Ed" and "Social & Behavioral Science" for Core GenEd: Social &
 * Behavioral Science. A category with no plain word keeps its printed name.
 */
export function designationLabel(
  { category, value }: Pick<CatalogDesignation, "category" | "value">,
  texts: DesignationTexts,
): { readonly label: string; readonly value: string } {
  // The catalog prints Communication and Quantitative Reasoning under one
  // category ("Comm QR"); each reads as its own requirement.
  const key =
    category === "Comm QR"
      ? value.startsWith("Quantitative")
        ? "quantitativeReasoning"
        : "communication"
      : labelKeys[category];
  return {
    label: key === undefined ? category : texts[key],
    value: category === "L&S Credit" ? texts.lsCreditValue : value,
  };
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

/**
 * The catalog edition the notes on designations come from, and the pages of
 * its PDF that define them. Another edition shows no notes until they are
 * checked against it. A mid-year update PDF of the same edition is assumed
 * to keep the definitions on the same pages.
 */
export const glossSource = {
  academicYear: "2026-27",
  firstPage: 4,
  lastPage: 6,
} as const;

/**
 * Designations by their category as the Guide prints it, each category and
 * its designations in first-seen order. The search keeps a course with any
 * of one category's designations and every category.
 */
export function designationsByCategory(
  designations: readonly DesignationList[],
): ReadonlyMap<string, readonly DesignationList[]> {
  const byCategory = new Map<string, DesignationList[]>();
  for (const designation of designations) {
    const group = byCategory.get(designation.category);
    if (group === undefined) {
      byCategory.set(designation.category, [designation]);
    } else {
      group.push(designation);
    }
  }
  return byCategory;
}

/** A course's Course Designation line in the newest Guide. */
export interface CatalogDesignations {
  /** The labels, in printed order; never empty. */
  readonly designations: readonly CatalogDesignation[];
  /** The course as the Guide lists it, such as "COMP SCI/E C E 252". */
  readonly catalogCode: string;
  /** The Guide's academic year, such as "2026-27". */
  readonly academicYear: string;
  /**
   * Madgrades' archived copy of the PDF that prints the line, the one link:
   * the Guide no longer serves its own.
   */
  readonly archiveUrl: string;
  /** The PDF's page that prints the line, from 1, when known. */
  readonly page: number | undefined;
}

/** The Guide's search for the course, which lands on its official entry. */
export function guideCourseUrl(catalogCode: string): string {
  return `https://guide.wisc.edu/search/?P=${encodeURIComponent(catalogCode)}`;
}

/** The Guide's course catalog index, for pages citing multiple courses. */
export const guideCoursesUrl = "https://guide.wisc.edu/courses/";

/** The Registrar's page on the Degree Audit Reporting System. */
export const darsUrl = "https://registrar.wisc.edu/dars/";

/**
 * Madgrades' archived copy of the Guide's PDF, opened at the page that prints
 * the line when known. The Guide no longer serves its own PDFs, so the copy
 * is the link.
 */
export function guidePdfHref(line: CatalogDesignations): string {
  return guideArchiveHref(line.archiveUrl, line.page);
}
