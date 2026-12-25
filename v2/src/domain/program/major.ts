import type { Course } from "../course/course.ts";
import type { Grades } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";
import type { CatalogNotes } from "./catalog-notes.ts";

/** A major on the Majors list: its page's slug, name and degree. */
export interface MajorSummary {
  /** The program's ID, such as `computer-sciences-bs`, which its URL uses. */
  readonly slug: string;
  /** The name as the Guide prints it, such as `Computer Sciences, BS`. */
  readonly name: string;
  /** The degree, such as `BS`, or empty when the Guide prints none. */
  readonly degree: string;
  /** The school offering it in plain words, or empty when unknown. */
  readonly school: string;
  /** The Guide page it starts on, or undefined. */
  readonly page: number | undefined;
  readonly notes: CatalogNotes;
}

/** A named option of a major, a path with requirements of its own. */
export interface MajorOption {
  /** Its own name, such as `Evolutionary Biology`. */
  readonly name: string;
  /** The Guide page it starts on, or undefined. */
  readonly page: number | undefined;
  readonly notes: CatalogNotes;
}

/**
 * The majors a search's words name, best first, for the search box's and
 * search page's majors group (Labs, `majors`).
 */
export interface MajorMatches {
  readonly majors: readonly MajorSummary[];
  /**
   * Whether they come before the courses: the words name the first major
   * outright, degree and all, as "bs comp sci" names Computer Sciences, BS.
   */
  readonly lead: boolean;
}

/**
 * How much of a requirement group the Guide asks for: every course, a number
 * of its items, at least a number of credits, or nothing it states.
 */
export type GroupRule =
  | { readonly kind: "all" }
  | { readonly kind: "courses"; readonly count: number }
  | { readonly kind: "credits"; readonly count: number }
  | { readonly kind: "unstated" };

/** One way to meet a requirement line: every listing in it, together. */
export interface RequirementOption {
  /** Listings such as `MATH 211`, taken together. */
  readonly listings: readonly string[];
  /** The title the Guide prints, such as `Calculus Sequence`. */
  readonly title: string;
}

/** A line of a requirement group, which any one of its options meets. */
export interface RequirementLine {
  /** Whether the Guide prints credits on the line itself. */
  readonly ownCredits: boolean;
  readonly options: readonly RequirementOption[];
}

/** A range of course numbers a group allows, such as `BIOLOGY 300 to 699`. */
export interface CourseRange {
  readonly subject: string;
  readonly first: number;
  /** Unset for "or above". */
  readonly last: number | undefined;
}

/** The credits the Guide prints beside a group: 4, or 10 to 13. */
export interface CreditSpan {
  readonly min: number;
  readonly max: number;
}

/** A group of a major's requirements, as the Guide groups them. */
export interface RequirementGroup {
  readonly number: number;
  /** The heading the Guide prints it under. */
  readonly section: string;
  /** Its own label, such as `Complete one:`, or empty. */
  readonly label: string;
  readonly rule: GroupRule;
  /** The credits printed beside it, or undefined when none are. */
  readonly credits: CreditSpan | undefined;
  readonly lines: readonly RequirementLine[];
  readonly ranges: readonly CourseRange[];
}

/** A course a requirement names, as a card. */
export interface MajorCourse {
  readonly listing: string;
  /** The course taught under the listing, unset when none was. */
  readonly course: Course | undefined;
  readonly grades: Grades;
  /** Every title the course has had, newest first. */
  readonly titles: readonly string[];
  /**
   * Whether the newest catalog is known to describe it, since it prints its
   * requisites or names it in another's. False says nothing.
   */
  readonly inCatalog: boolean;
  /** The newest term it ran in, set only when that is 3 or more years ago. */
  readonly lastTerm: Term | undefined;
}

/** Where the Guide prints the major. */
export interface GuideCitation {
  readonly academicYear: string;
  /**
   * Madgrades' archived copy of the PDF, the one link: the Guide no longer
   * serves its own.
   */
  readonly archiveUrl: string;
  readonly page: number | undefined;
}

/** Everything a major's page shows. */
export interface MajorView {
  readonly slug: string;
  readonly name: string;
  readonly degree: string;
  /** The school offering it in plain words, or empty when unknown. */
  readonly school: string;
  readonly isMajor: boolean;
  /** Whether Madgrades found the major's page in the Guide's text. */
  readonly found: boolean;
  readonly citation: GuideCitation | undefined;
  readonly notes: CatalogNotes;
  /** Its named options in the Guide's order; empty from an older API. */
  readonly options: readonly MajorOption[];
  readonly groups: readonly RequirementGroup[];
  /** Each listing the groups name, by listing. */
  readonly courses: ReadonlyMap<string, MajorCourse>;
}
