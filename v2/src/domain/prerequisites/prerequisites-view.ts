import type { Course } from "../course/course.ts";
import type { Grades } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";
import type { GuideRequisites } from "./guide-requisites.ts";
import type { LaterRequirement } from "./later-requirement.ts";
import {
  namedListings,
  type CourseCard,
  type RequirementState,
} from "./requirement.ts";

/** A course whose requirement names the page's course. */
export interface LaterCourse {
  readonly code: string;
  readonly title: string;
  /** Its listings in its latest term, such as `COMP SCI 540`. */
  readonly codes: readonly string[];
  readonly grades: Grades;
  readonly requirement: LaterRequirement;
  /** Its last term, set only when it hasn't been taught in years. */
  readonly lastTerm: Term | undefined;
  /** What a tick on this course is stored as. */
  readonly key: string;
}

/** Everything a course's prerequisites page shows. */
export interface PrerequisitesView {
  readonly course: Course;
  /** Its listings in its latest term, the heading's first. */
  readonly codes: readonly string[];
  /** What a tick on this course is stored as. */
  readonly key: string;
  /** The Guide's words; unset when the API doesn't say. */
  readonly guide: GuideRequisites | undefined;
  readonly requirement: RequirementState;
  /**
   * Who the Guide keeps out, in its words, such as "Not open to graduate
   * students": read by the student, never checked.
   */
  readonly restrictions: readonly string[];
  /** Checks on a standing that `restrictions` keep out (`keptOutKey`). */
  readonly keptOut: readonly string[];
  /** Courses whose credit keeps a student out of this one. */
  readonly exclusions: readonly CourseCard[];
  /** A card for every listing the requirement and later courses name. */
  readonly cards: ReadonlyMap<string, CourseCard>;
  readonly later: readonly LaterCourse[];
}

/** The listings a view's read requisites name, each once, in the Guide's order. */
export function requisiteListings(view: PrerequisitesView): readonly string[] {
  return view.requirement.kind === "understood"
    ? namedListings(view.requirement.tree)
    : [];
}
