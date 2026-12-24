import type { Grades } from "../grades/grades.ts";
import type { NonLetterGrades } from "../grades/non-letter-grades.ts";
import type { MajorMatches } from "../program/major.ts";
import type { Term } from "../terms/term.ts";
import type { TimeframePreset } from "../terms/timeframe.ts";
import type { Offering } from "./course-cues.ts";
import type { DesignationList } from "./course-tags.ts";

/** A course across its terms, such as COMP SCI 577. */
export interface Course {
  /** The current ID, which the API's other calls take. */
  readonly id: string;
  /** Earlier UUIDs from classic Madgrades, when the course ID changed. */
  readonly legacyIds?: readonly string[] | undefined;
  /** The permanent short code, which its URL uses. */
  readonly code: string;
  readonly number: string;
  /** Subject codes, such as `266`, by code. */
  readonly subjectCodes: readonly string[];
  readonly title: string;
  readonly graded: number;
  /** Average class size: A to F grades per grade report. */
  readonly averageGraded: number;
  /** Unset when the course never gave A to F grades. */
  readonly gpa: number | undefined;
}

/** A course suggestion returned by `/suggest` or `/suggest/courses`. */
export interface CourseSuggestion {
  readonly id: string;
  readonly code: string;
  readonly number: string;
  readonly subjectCodes: readonly string[];
  readonly title: string;
  readonly codes?: readonly string[];
  readonly grades?: Grades;
  readonly gradesTimeframe?: TimeframePreset | undefined;
  readonly lastTerm?: Term | undefined;
  readonly lastTermLabel?: string | undefined;
  readonly offering?: Offering | undefined;
  readonly gradedPerYear?: number | undefined;
  /**
   * Whether the query is a subject and number, such as "bio 130", naming it;
   * unset for suggestions that didn't come from a search.
   */
  readonly exactMatch?: boolean | undefined;
}

/** Combined autocomplete suggestions returned by `/suggest` in one call. */
export interface SuggestResult {
  readonly courses: readonly CourseSuggestion[];
  readonly subjects: readonly Subject[];
  readonly instructors: readonly Instructor[];
  /**
   * Catalog designations the words name, such as Core GenEd: Social &
   * Behavioral Science; empty unless asked for (Labs, `catalog-tags`).
   */
  readonly designations: readonly DesignationList[];
  /** Whether the words name one outright, so the lists come before courses. */
  readonly designationsLead?: boolean | undefined;
  /**
   * Majors the words name; undefined unless asked for (Labs, `majors`) or
   * when none match.
   */
  readonly majors?: MajorMatches | undefined;
}

/** A subject, such as COMP SCI. */
export interface Subject {
  readonly code: string;
  readonly name: string;
  readonly abbreviation: string;
  readonly graded: number;
  readonly averageGraded: number;
  readonly gpa: number | undefined;
}

/** An instructor; data on them starts in Summer 2006. */
export interface Instructor {
  readonly id: string;
  /** The permanent short code, which their URL uses. */
  readonly code: string;
  readonly name: string;
  readonly graded: number;
  readonly averageGraded: number;
  readonly gpa: number | undefined;
  readonly grades?: Grades | undefined;
}

/** One section's grades in an offering. Before Summer 2006 it has no instructors. */
export interface SectionGrades {
  readonly section: string;
  readonly instructorIds: readonly string[];
  readonly grades: Grades;
  readonly nonLetter?: NonLetterGrades | undefined;
}

/** A course's grades in one term. */
export interface OfferingGrades {
  readonly termCode: number;
  readonly grades: Grades;
  readonly nonLetter?: NonLetterGrades | undefined;
  readonly sections: readonly SectionGrades[];
}

/** Everything the course page charts: totals, per term and per instructor. */
export interface CourseGrades {
  readonly total: Grades;
  readonly totalNonLetter?: NonLetterGrades | undefined;
  readonly offerings: readonly OfferingGrades[];
  readonly instructors: ReadonlyMap<string, Grades>;
}
