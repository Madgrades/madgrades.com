import type { Course } from "../course/course.ts";
import type { Grades } from "../grades/grades.ts";
import {
  namedListings,
  type CourseCard,
  type Requirement,
  type RequirementState,
} from "./requirement.ts";

/** How a later course's requirement names the page's course. */
export type LaterKind = "required" | "one-of" | "same-time";

/** A course whose requirement names the page's course. */
export interface LaterCourse {
  readonly code: string;
  readonly title: string;
  /** Its listings in its latest term, such as `COMP SCI 540`. */
  readonly codes: readonly string[];
  readonly grades: Grades;
  readonly kind: LaterKind;
  /** Its own requirement, when Madgrades read it in full. */
  readonly requirement: Requirement | undefined;
  /** What a tick on this course is stored as. */
  readonly key: string;
}

/** Where the Guide printed the requirement. */
export interface GuideCitation {
  /** Such as `2026-27`. */
  readonly academicYear: string;
  /**
   * Madgrades' archived copy, which doesn't change, and the one link: the
   * Guide no longer serves its own PDFs.
   */
  readonly archiveUrl: string;
  /** The PDF's page, from 1, when known. */
  readonly page: number | undefined;
}

/** Everything a course's prerequisites page shows. */
export interface PrerequisitesView {
  readonly course: Course;
  /** Its listings in its latest term, the heading's first. */
  readonly codes: readonly string[];
  /** What a tick on this course is stored as. */
  readonly key: string;
  /** The Guide's wording. */
  readonly text: string;
  readonly requirement: RequirementState;
  /** Courses whose credit keeps a student out of this one. */
  readonly exclusions: readonly CourseCard[];
  /** A card for every listing the requirement and later courses name. */
  readonly cards: ReadonlyMap<string, CourseCard>;
  readonly later: readonly LaterCourse[];
  readonly citation: GuideCitation | undefined;
}

/** The listings a view's requisites name, each once, in the Guide's order. */
export function requisiteListings(view: PrerequisitesView): readonly string[] {
  return view.requirement.kind === "understood"
    ? namedListings(view.requirement.tree)
    : view.requirement.kind === "unclear"
      ? view.requirement.named
      : [];
}
