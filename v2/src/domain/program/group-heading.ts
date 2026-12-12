import type { RequirementGroup } from "./major.ts";

/** How the Guide words a group's rule, which the rule chip already says. */
const rulePhrase =
  /\s*\((?:complete|select|choose|take)\b[^)]*\)|(?:^|:)\s*(?:complete|select|choose|take)\b.*$/i;

/** A label that is a credits cell or a column header, not a name. */
const notAName = /^(?:credits?|[\d\s.,–-]*)$/i;

/**
 * A label that is pieces of a table's row, such as `3-4 Asia`, `303
 * Nonviolence`, `Present)` or `AFRICAN/3 FOLKLORE`: it starts with a number,
 * ends with a credits cell, closes a bracket it never opened or names a
 * cross-listing.
 */
const tableScraps = /^\d|\s\d+(?:-\d+)?$|^[^(]*\)|[A-Z]{2,}\s*\//;

/** A longer label is a sentence of the Guide's, not a group's name. */
const longestName = 60;

/** The heading every major's list starts under, which says nothing new. */
const majorPrefix = /^requirements for the major\b\s*/i;

/**
 * A section heading as a name. The Guide stacks an upper-case heading over a
 * mixed-case one ("ADDITIONAL MATHEMATICS Linear Algebra"); the inner one
 * names the group. An upper-case heading alone reads in sentence case.
 */
function sectionName(section: string): string {
  const text = section.trim().replace(majorPrefix, "");
  const inner = /^(?:[A-Z&,/-]+\s+)+([A-Z][a-z].*)$/.exec(text);
  if (inner?.[1] !== undefined) {
    return inner[1];
  }
  return text === text.toUpperCase()
    ? text.charAt(0) + text.slice(1).toLowerCase()
    : text;
}

/**
 * A group's heading: its label without the rule's wording, such as
 * `Microeconomic Theory` from `Microeconomic Theory (complete one):`, or its
 * section heading when that leaves nothing that names it.
 */
export function groupHeading(group: RequirementGroup): string {
  const name = group.label.replace(rulePhrase, "").replace(/:\s*$/, "").trim();
  if (
    name !== "" &&
    name.length <= longestName &&
    !notAName.test(name) &&
    !tableScraps.test(name)
  ) {
    return name;
  }
  return sectionName(group.section);
}
