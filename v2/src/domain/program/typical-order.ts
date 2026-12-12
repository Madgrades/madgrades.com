import type { MajorView, RequirementGroup } from "./major.ts";

/** A pick-one group longer than this is left out of the order: too many ways. */
const shortChoice = 4;

/**
 * The listings a typical order covers, in the Guide's order: every line of
 * an "all of" group and the first lines a short "pick" group asks for, each
 * by its first option. Longer choices and credit groups have too many ways
 * through to show one.
 */
function orderedListings(groups: readonly RequirementGroup[]): string[] {
  const listings: string[] = [];
  for (const group of groups) {
    const lines =
      group.rule.kind === "all"
        ? group.lines
        : group.rule.kind === "courses" && group.lines.length <= shortChoice
          ? group.lines.slice(0, group.rule.count)
          : [];
    for (const line of lines) {
      listings.push(...(line.options[0]?.listings ?? []));
    }
  }
  return listings;
}

/**
 * One way through a major's courses, in steps: a course goes one step after
 * the latest of the courses in the order its requisites name, so courses
 * with no prerequisites among them come first. Courses that may be taken at
 * the same time don't order each other. Empty when fewer than two of the
 * courses are on Madgrades.
 */
export function typicalOrder(
  view: Pick<MajorView, "groups" | "courses" | "links">,
): readonly (readonly string[])[] {
  // One listing per course: cross-listed codes name the same course.
  const listingOf = new Map<string, string>();
  for (const listing of orderedListings(view.groups)) {
    const id = view.courses.get(listing)?.course?.id;
    if (id !== undefined && !listingOf.has(id)) {
      listingOf.set(id, listing);
    }
  }
  if (listingOf.size < 2) {
    return [];
  }
  const earlier = new Map<string, string[]>();
  for (const link of view.links) {
    if (
      link.kind !== "concurrent" &&
      listingOf.has(link.courseId) &&
      listingOf.has(link.earlierId)
    ) {
      earlier.set(link.courseId, [
        ...(earlier.get(link.courseId) ?? []),
        link.earlierId,
      ]);
    }
  }
  const steps = new Map<string, number>();
  const visiting = new Set<string>();
  // A cycle in the catalog's links counts as no prerequisite.
  const step = (id: string): number => {
    const known = steps.get(id);
    if (known !== undefined) {
      return known;
    }
    if (visiting.has(id)) {
      return -1;
    }
    visiting.add(id);
    const before = (earlier.get(id) ?? []).map(step);
    visiting.delete(id);
    const value = before.length === 0 ? 0 : Math.max(...before) + 1;
    steps.set(id, value);
    return value;
  };
  const columns: string[][] = [];
  for (const [id, listing] of listingOf) {
    const at = step(id);
    (columns[at] ??= []).push(listing);
  }
  return columns.filter((column) => column.length > 0);
}
