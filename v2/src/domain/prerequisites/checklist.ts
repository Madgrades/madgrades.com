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

/**
 * What is still needed, as groups of options: the student needs one of
 * each group. It follows the closest way to meet the requirement, the one
 * with the fewest open groups (the first such in the Guide's order), and is
 * empty once it's met.
 */
export function stillNeeded(
  node: Requirement,
  ticks: ReadonlySet<string>,
): readonly (readonly Requirement[])[] {
  if (isMet(node, ticks)) {
    return [];
  }
  switch (node.kind) {
    case "course":
    case "condition":
      return [[node]];
    case "all":
      return node.parts.flatMap((part) => stillNeeded(part, ticks));
    case "any": {
      // A plain list of options is one group; otherwise follow the closest.
      if (node.parts.every(isLeaf)) {
        return [node.parts];
      }
      const counts = node.parts.map((part) => openCount(part, ticks));
      const closest = node.parts[counts.indexOf(Math.min(...counts))];
      return closest === undefined ? [] : stillNeeded(closest, ticks);
    }
  }
}
