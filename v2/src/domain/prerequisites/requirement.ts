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
 * A requirement as the Guide prints it, read into a tree. "all" needs every
 * part and "any" one of them; `sameTime` marks a group the Guide allows
 * taking at the same time as the course, checked the same way.
 */
export type Requirement =
  | {
      readonly kind: "all" | "any";
      readonly parts: readonly Requirement[];
      readonly sameTime: boolean;
    }
  | {
      readonly kind: "course";
      /** The listing as the Guide prints it, such as `COMP SCI 300`. */
      readonly listing: string;
      /** What a tick on this course is stored as ({@link tickKey}). */
      readonly key: string;
      /** The Guide allows taking it at the same time. */
      readonly sameTimeOk: boolean;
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
 * A course's current requirement: none, one Madgrades read in full and can
 * check, or one it couldn't fully read (a part it didn't understand, or a
 * course that counts only before some semester), shown as the Guide's words.
 */
export type RequirementState =
  | { readonly kind: "none" }
  | { readonly kind: "understood"; readonly tree: Requirement }
  | {
      readonly kind: "unclear";
      /** The listings the wording names, in order. */
      readonly named: readonly string[];
    };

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
