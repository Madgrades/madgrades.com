import type { RequirementGroup } from "./major.ts";
import { cleaned } from "./guide-text.ts";

/** The heading of the table that sums the major up. */
export const summaryOf = /^summary of/i;

/** Whether a group is a row of the table that sums the major up. */
export const isSummary = (group: RequirementGroup): boolean =>
  summaryOf.test(group.section.trim());

const total = /^total credits$/i;

/** Credits for any course at all, so the Guide may print no list of them. */
const freeElectives = /^free electives?\b/i;

/**
 * The rows of the "Summary of Requirements" table that the page has nowhere
 * else: the total, unless a table below has the same, free electives without
 * a section of their own, and footnotes, which have no credits. The other rows
 * give the credits of a part of the major: most name a section below, some a
 * part of one or a course in it. The numbers are the Guide's, never our sums.
 */
export function leftOfSummary(
  groups: readonly RequirementGroup[],
): readonly RequirementGroup[] {
  const others = groups.filter((group) => !isSummary(group));
  return groups.filter((group) => {
    const label = cleaned(group.label);
    return (
      isSummary(group) &&
      (total.test(label)
        ? !others.some(
            (other) =>
              total.test(cleaned(other.label)) &&
              other.credits?.min === group.credits?.min &&
              other.credits?.max === group.credits?.max,
          )
        : freeElectives.test(label)
          ? !others.some(
              (other) =>
                freeElectives.test(other.section) ||
                freeElectives.test(other.label),
            )
          : label.includes(": ") && group.credits === undefined)
    );
  });
}
