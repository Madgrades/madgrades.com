import { isLeaf, type Requirement } from "./requirement.ts";
import { isTicked } from "./ticks.ts";

/**
 * Whether the ticks meet a requirement, checked exactly as read: "all"
 * needs every part, "any" one part, and a course or condition counts only
 * when ticked, by itself or as one of an "A or B" condition.
 */
export function isMet(node: Requirement, ticks: ReadonlySet<string>): boolean {
  switch (node.kind) {
    case "course":
    case "condition":
      return isTicked(node.key, ticks);
    case "all":
      return node.parts.every((part) => isMet(part, ticks));
    case "any":
      return node.parts.some((part) => isMet(part, ticks));
  }
}

/** How many open groups stand between the ticks and meeting `node`. */
function openCount(node: Requirement, ticks: ReadonlySet<string>): number {
  if (isMet(node, ticks)) {
    return 0;
  }
  switch (node.kind) {
    case "course":
    case "condition":
      return 1;
    case "all":
      return node.parts.reduce((sum, part) => sum + openCount(part, ticks), 0);
    case "any":
      return Math.min(...node.parts.map((part) => openCount(part, ticks)));
  }
}

/** Whether any course or condition in `node` is ticked. */
export function hasTick(
  node: Requirement,
  ticks: ReadonlySet<string>,
): boolean {
  return isLeaf(node)
    ? isTicked(node.key, ticks)
    : node.parts.some((part) => hasTick(part, ticks));
}

/** What is still needed, and the other ways to meet the requirement. */
export interface StillNeeded {
  /** Groups of options: the student needs one of each group. */
  readonly groups: readonly (readonly Requirement[])[];
  /**
   * The ways not followed, in the Guide's order, such as a standing. Any one
   * of them, with the ticks, meets the whole requirement.
   */
  readonly otherWays: readonly Requirement[];
  /** Ways not followed that replace one of several parts still needed. */
  readonly partWays: readonly Requirement[];
}

/**
 * What is still needed to meet a requirement, empty once it's met. Where
 * the requirement has several ways, it follows the way the student has
 * ticked something in, the one with the fewest open groups among those,
 * and the Guide's first way when nothing is ticked, so a standing or
 * program is never named as still needed while a course route has ticks.
 * The ways not followed are listed apart.
 */
export function stillNeeded(
  node: Requirement,
  ticks: ReadonlySet<string>,
): StillNeeded {
  if (isMet(node, ticks)) {
    return { groups: [], otherWays: [], partWays: [] };
  }
  switch (node.kind) {
    case "course":
    case "condition":
      return { groups: [[node]], otherWays: [], partWays: [] };
    case "all": {
      const open = node.parts
        .filter((part) => !isMet(part, ticks))
        .map((part) => stillNeeded(part, ticks));
      const [only] = open;
      return open.length === 1 && only !== undefined
        ? only
        : {
            groups: open.flatMap((part) => part.groups),
            otherWays: [],
            partWays: open.flatMap((part) => [
              ...part.otherWays,
              ...part.partWays,
            ]),
          };
    }
    case "any": {
      // A plain list of options is one group.
      if (node.parts.every(isLeaf)) {
        return { groups: [node.parts], otherWays: [], partWays: [] };
      }
      const ticked = node.parts.filter((part) => hasTick(part, ticks));
      const candidates = ticked.length > 0 ? ticked : node.parts.slice(0, 1);
      const counts = candidates.map((part) => openCount(part, ticks));
      const chosen = candidates[counts.indexOf(Math.min(...counts))];
      if (chosen === undefined) {
        return { groups: [], otherWays: [], partWays: [] };
      }
      const inner = stillNeeded(chosen, ticks);
      return {
        groups: inner.groups,
        otherWays: [
          ...node.parts.filter((part) => part !== chosen),
          ...inner.otherWays,
        ],
        partWays: inner.partWays,
      };
    }
  }
}

/** A listing's subject code: `COMP SCI` for `COMP SCI 300`. */
export function listingSubject(listing: string): string {
  return listing.slice(0, listing.lastIndexOf(" "));
}

/**
 * How a still-needed group is named above its options: one course on its
 * own, courses of one subject ("One of these MATH courses"), courses of
 * several subjects, or a mix with conditions such as a standing.
 */
export type NeededGroupKind =
  | { readonly kind: "only-course" }
  | { readonly kind: "only-other" }
  | { readonly kind: "subject"; readonly subject: string }
  | { readonly kind: "courses" }
  | { readonly kind: "mixed" };

/** A still-needed group's kind, for its label ({@link NeededGroupKind}). */
export function neededGroupKind(
  group: readonly Requirement[],
): NeededGroupKind {
  const [first] = group;
  if (group.length === 1 && first !== undefined) {
    return { kind: first.kind === "course" ? "only-course" : "only-other" };
  }
  const subjects = new Set<string>();
  for (const option of group) {
    if (option.kind !== "course") {
      return { kind: "mixed" };
    }
    subjects.add(listingSubject(option.listing));
  }
  const [subject] = subjects;
  return subjects.size === 1 && subject !== undefined && subject !== ""
    ? { kind: "subject", subject }
    : { kind: "courses" };
}
