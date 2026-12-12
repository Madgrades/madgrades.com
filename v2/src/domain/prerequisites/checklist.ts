import { isLeaf, type Requirement } from "./requirement.ts";

/**
 * Whether the ticks meet a requirement, checked exactly as read: "all"
 * needs every part, "any" one part, and a course or condition counts only
 * when ticked. Nothing is inferred.
 */
export function isMet(node: Requirement, ticks: ReadonlySet<string>): boolean {
  switch (node.kind) {
    case "course":
    case "condition":
      return ticks.has(node.key);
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
function hasTick(node: Requirement, ticks: ReadonlySet<string>): boolean {
  return isLeaf(node)
    ? ticks.has(node.key)
    : node.parts.some((part) => hasTick(part, ticks));
}

/** What is still needed, and the other ways to meet the requirement. */
export interface StillNeeded {
  /** Groups of options: the student needs one of each group. */
  readonly groups: readonly (readonly Requirement[])[];
  /** The ways not followed, in the Guide's order, such as a standing. */
  readonly otherWays: readonly Requirement[];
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
    return { groups: [], otherWays: [] };
  }
  switch (node.kind) {
    case "course":
    case "condition":
      return { groups: [[node]], otherWays: [] };
    case "all": {
      const parts = node.parts.map((part) => stillNeeded(part, ticks));
      return {
        groups: parts.flatMap((part) => part.groups),
        otherWays: parts.flatMap((part) => part.otherWays),
      };
    }
    case "any": {
      // A plain list of options is one group.
      if (node.parts.every(isLeaf)) {
        return { groups: [node.parts], otherWays: [] };
      }
      const ticked = node.parts.filter((part) => hasTick(part, ticks));
      const candidates = ticked.length > 0 ? ticked : node.parts.slice(0, 1);
      const counts = candidates.map((part) => openCount(part, ticks));
      const chosen = candidates[counts.indexOf(Math.min(...counts))];
      if (chosen === undefined) {
        return { groups: [], otherWays: [] };
      }
      const inner = stillNeeded(chosen, ticks);
      return {
        groups: inner.groups,
        otherWays: [
          ...node.parts.filter((part) => part !== chosen),
          ...inner.otherWays,
        ],
      };
    }
  }
}
