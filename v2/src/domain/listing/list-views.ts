import type { CourseCues } from "../course/course-cues.ts";
import type { DesignationList, TagSuggestion } from "../course/course-tags.ts";
import type { Grades } from "../grades/grades.ts";
import type { MajorMatches } from "../program/major.ts";
import type { Term } from "../terms/term.ts";

/**
 * The explore and search pages' views, as the API's page methods return
 * them: rows and cards shaped as the pages show them, with their filters'
 * chips.
 */

/** A picked subject or instructor, as its filter chip shows it. */
export interface FilterChoice {
  /** The subject's code or the instructor's ID. */
  readonly id: string;
  readonly label: string;
}

/** A row of the explore table: a course, an instructor or a subject. */
export interface ExploreRowView {
  /** The course's or instructor's ID, or the subject's code. */
  readonly id: string;
  /** The course's or instructor's short code, which their URLs use; empty for subjects. */
  readonly code: string;
  readonly name: string;
  /** A course's codes, such as "COMP SCI 577"; none for the others. */
  readonly codes: readonly string[];
  readonly graded: number;
  readonly averageGraded: number;
  readonly gpa: number | undefined;
  /** The entity's A to F grade counts, for the row's sparkline. */
  readonly grades: Grades | undefined;
  /** A course's row cues; instructors and subjects have none. */
  readonly cues: CourseCues | undefined;
  /**
   * How many courses the instructor taught or the subject lists; 0 for
   * courses.
   */
  readonly courseCount: number;
  /**
   * The newest term the instructor taught or the subject had a course in;
   * undefined for courses, whose cues carry it.
   */
  readonly lastTerm: Term | undefined;
}

/** A page of the explore table, with what its filters and notes show. */
export interface ExploreView {
  readonly rows: readonly ExploreRowView[];
  readonly pages: number;
  /** The filters' subjects that exist. */
  readonly subjects: readonly FilterChoice[];
  /** The filters' instructors that exist; the others are ignored, as v1. */
  readonly instructors: readonly FilterChoice[];
  /** The oldest term the totals count, since they count every term. */
  readonly firstTerm: Term | undefined;
}

/** How regularly a course is offered, as a search facet. */
export type OfferingFilter = "every-term" | "fall" | "spring" | "summer";

/** Why a course matched a search via an instructor who taught it. */
export interface MatchedInstructor {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly firstYear: number;
  readonly lastYear: number;
}

/** An instructor whose name matches a search query, with their active span. */
export interface MatchingInstructor {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly firstTerm: Term | undefined;
  readonly lastTerm: Term | undefined;
}

/** A course as a search result's card shows it. */
export interface CourseCardView {
  readonly id: string;
  /** The course's short code, which its URL uses. */
  readonly code: string;
  readonly title: string;
  /** Such as "COMP SCI 577", one per subject. */
  readonly codes: readonly string[];
  readonly cues: CourseCues;
  /** Present when the course matched through a matching instructor. */
  readonly matchedInstructor?: MatchedInstructor | undefined;
  /** Its A to F grades in the term searched, when the search named one. */
  readonly termGraded?: number | undefined;
}

/** A page of search results, with what the page's filters and banners show. */
export interface SearchView {
  /**
   * The courses a subject and number query, such as "bio 130", names, on the
   * first page; `courses`, `total` and `pages` leave them out.
   */
  readonly exactMatches: readonly CourseCardView[];
  readonly courses: readonly CourseCardView[];
  /** How many courses match in all. */
  readonly total: number;
  readonly pages: number;
  readonly subjects: readonly FilterChoice[];
  readonly instructors: readonly FilterChoice[];
  readonly compareCourse: CourseCardView | undefined;
  /** What the search corrected misspelled words to, such as "theatre 100". */
  readonly correctedQuery: string | undefined;
  /** Instructors whose names match the query, when returned by the API. */
  readonly matchingInstructors?: readonly MatchingInstructor[] | undefined;
  /** The catalog designations the search asked for, in its order. */
  readonly designations: readonly DesignationList[];
  /**
   * Every catalog designation, the most courses first, when the request
   * asked for them (`listDesignations`); empty otherwise.
   */
  readonly allDesignations?: readonly DesignationList[] | undefined;
  /**
   * Catalog designations the words name, on the first page. Shown only with
   * the Labs `catalog-tags` flag on.
   */
  readonly matchingDesignations?: readonly TagSuggestion[] | undefined;
  /** Whether they come before the other matches. */
  readonly matchingDesignationsLead?: boolean | undefined;
  /**
   * Majors the words name, on the first page; undefined when none match.
   * Shown only with the Labs `majors` flag on.
   */
  readonly majors?: MajorMatches | undefined;
}

/** What an explore page asks for. */
export interface ExploreRequest {
  readonly entity: "course" | "instructor" | "subject";
  /** `name`, `courses` and `lastTerm` are for instructors and subjects only. */
  readonly sort:
    "graded" | "gpa" | "averageGraded" | "name" | "courses" | "lastTerm";
  readonly ascending: boolean;
  readonly subjects: readonly string[];
  readonly instructors: readonly string[];
  /** Unset for v1's default, which the API applies. */
  readonly minGraded: number | undefined;
  /** Unset for v1's default, which the API applies. */
  readonly minAverageGraded: number | undefined;
  /** From 1. */
  readonly page: number;
}

/** What a search page asks for. */
export interface SearchRequest {
  /** The words; empty lists every course. */
  readonly query: string;
  readonly subjects: readonly string[];
  readonly instructors: readonly string[];
  readonly sort: "relevance" | "number" | "number_desc";
  /** From 1. */
  readonly page: number;
  /** The course being compared, if any. */
  readonly compareWith: string | undefined;
  /** Only courses offered in this term, or undefined for any. */
  readonly termCode?: number | undefined;
  /** Only courses with this offering pattern, or undefined for any. */
  readonly offeringPattern?: OfferingFilter | undefined;
  /** Course level bands to include (`100`..`600`, `700` for 700+), or empty for any. */
  readonly levels?: readonly number[] | undefined;
  /**
   * Catalog designations' slugs, or empty for any: a course needs at least
   * one of each category's, such as Breadth: Humanities or Literature, and
   * every category.
   */
  readonly designations?: readonly string[] | undefined;
  /** Whether to return every designation, for the filter's choices. */
  readonly listDesignations?: boolean | undefined;
}
