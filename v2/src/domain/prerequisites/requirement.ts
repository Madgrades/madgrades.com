import type { Grades } from "../grades/grades.ts";

/**
 * A part of a course's requirement that is not a course: the student says
 * whether it is true for them, since Madgrades can't know.
 */
export type Condition =
  | {
      readonly kind: "standing";
      /** Such as `sophomore` or `graduate/professional`. */
      readonly levels: readonly string[];
      /**
       * Whether higher standings count too, nobody but these, or, for
       * standings with none above them, just what they say.
       */
      readonly reach: "or-higher" | "only" | "as-named";
    }
  | {
      readonly kind: "program";
      /** Such as `declared in`. */
      readonly verb: string;
      readonly names: readonly string[];
    }
  | { readonly kind: "placement"; readonly targets: readonly string[] }
  | { readonly kind: "gen-ed"; readonly code: string }
  | { readonly kind: "consent"; readonly of: string }
  | {
      readonly kind: "credits";
      readonly count: number;
      readonly subject: string;
    }
  | { readonly kind: "audience"; readonly text: string };

/**
 * When the Guide wants a required course taken: before this one, before it
 * or in the same semester ("or concurrent enrollment"), or only in the same
 * semester ("concurrent enrollment in").
 */
export type CourseTiming = "before" | "before-or-with" | "with";

/**
 * A requirement as the Guide prints it, read into a tree. "all" needs every
 * part and "any" one of them.
 */
export type Requirement =
  | {
      readonly kind: "all" | "any";
      readonly parts: readonly Requirement[];
    }
  | {
      readonly kind: "course";
      /** The listing as the Guide prints it, such as `COMP SCI 300`. */
      readonly listing: string;
      /** What a tick on this course is stored as ({@link tickKey}). */
      readonly key: string;
      readonly timing: CourseTiming;
      /** The lowest grade the Guide asks for, such as `C`. */
      readonly minGrade: string | undefined;
    }
  | {
      readonly kind: "condition";
      readonly condition: Condition;
      /** What a tick on this condition is stored as. */
      readonly key: string;
    };

/** A requirement's "all" or "any" group. */
export type RequirementGroup = Extract<Requirement, { kind: "all" | "any" }>;

/** A requirement's course or condition. */
export type RequirementLeaf = Exclude<Requirement, RequirementGroup>;

/** Whether a requirement is a single course or condition. */
export function isLeaf(node: Requirement): node is RequirementLeaf {
  return node.kind === "course" || node.kind === "condition";
}

/**
 * A course's current requirement: none, which only the Guide saying so
 * makes it; unknown, when we don't have the Guide's words; one Madgrades
 * read in full and can check; or one it couldn't fully read (a part it
 * didn't understand, or a course that counts only before some semester),
 * shown as the Guide's words alone: a list of the courses they name would
 * mix up ones to take with placements, exclusions and the course itself.
 */
export type RequirementState =
  | { readonly kind: "none" }
  | { readonly kind: "unknown" }
  | { readonly kind: "understood"; readonly tree: Requirement }
  | { readonly kind: "unclear" };

/** A course a requirement names, as a card. */
export interface CourseCard {
  readonly listing: string;
  /** The course taught under the listing most recently, if any. */
  readonly course:
    | {
        readonly code: string;
        readonly title: string;
      }
    | undefined;
  readonly grades: Grades;
  /** Whether the course has a prerequisites page to link to. */
  readonly hasPage: boolean;
  /** What a tick on this course is stored as. */
  readonly key: string;
  /** Its own requisites in the Guide's words, sent for a direct requisite. */
  readonly requisitesText: string | undefined;
}

/**
 * What a tick on a course is stored as: its permanent code when Madgrades
 * knows the course, so a tick counts on every page that names it under any
 * of its listings, or else the listing.
 */
export function tickKey(listing: string, courseCode: string | undefined) {
  return courseCode === undefined
    ? `listing:${listing.toUpperCase()}`
    : `course:${courseCode}`;
}

/**
 * What a tick on a course to take in the same semester is stored as: apart
 * from {@link tickKey}, since having taken it earlier doesn't meet it.
 */
export function withTickKey(key: string): string {
  return `with:${key}`;
}

/**
 * What a tick on a course that needs a grade is stored as: apart from
 * {@link tickKey}, since a tick on another page says it was taken, not how
 * it went.
 */
export function gradeTickKey(key: string, minGrade: string): string {
  return `grade-${minGrade}:${key}`;
}

/** The listings a requirement names, each once, in order. */
export function namedListings(tree: Requirement): readonly string[] {
  const listings = new Set<string>();
  const visit = (node: Requirement): void => {
    if (node.kind === "course") {
      listings.add(node.listing);
    } else if (node.kind !== "condition") {
      node.parts.forEach(visit);
    }
  };
  visit(tree);
  return [...listings];
}

/**
 * A requirement's identity from what it holds, such as `any(course:x,
 * course:y)`, so a label worked out on the server finds its group in the
 * browser.
 */
export function requirementKey(node: Requirement): string {
  return node.kind === "course" || node.kind === "condition"
    ? node.key
    : `${node.kind}(${node.parts.map(requirementKey).join(",")})`;
}
