import { isMet, stillNeeded } from "../../domain/prerequisites/checklist.ts";
import type { Requirement } from "../../domain/prerequisites/requirement.ts";
import { shortListings } from "../../domain/prerequisites/requisite-summary.ts";
import { fillTemplate } from "../../i18n/fill-template.ts";

/**
 * Where a course in "Required for" stands, said in words as well as
 * colour: met, partly met (some of its other requisites are checked), or
 * open, with what it needs besides the page's course.
 */
export interface LaterStatus {
  readonly state: "met" | "partial" | "open";
  /** Groups still needed besides the page's course, each a set of options. */
  readonly groups: readonly (readonly Requirement[])[];
}

/**
 * A course's status once the page's course counts as taken: with nothing
 * checked it's always open (or met when it needs nothing else), so a row
 * never changes colour before the student has checked anything.
 */
export function laterStatus(
  requirement: Requirement | undefined,
  courseKey: string,
  ticks: ReadonlySet<string>,
): LaterStatus {
  if (requirement === undefined) {
    return { state: "open", groups: [] };
  }
  const base = new Set([courseKey]);
  const before = stillNeeded(requirement, base).groups;
  if (ticks.size === 0) {
    return { state: "open", groups: before };
  }
  const counted = new Set([...ticks, courseKey]);
  if (isMet(requirement, counted)) {
    return { state: "met", groups: [] };
  }
  const now = stillNeeded(requirement, counted).groups;
  return {
    state: now.length < before.length ? "partial" : "open",
    groups: now,
  };
}

export interface NeedsWords {
  readonly locale: string;
  /** "one of {options}". */
  readonly oneOf: string;
  /** By count: "2 others", the last item of an "or" list. */
  readonly others: Readonly<Record<number, string>>;
  /** By count: "(and 2 more)", after the named groups. */
  readonly andMore: Readonly<Record<number, string>>;
  readonly condition: (node: Requirement) => string;
}

/** Single courses named before the rest are counted. */
const shownSingles = 3;
/** Options of one group named before the rest are counted. */
const shownOptions = 3;

function groupWords(group: readonly Requirement[], words: NeedsWords): string {
  const listings = shortListings(
    group.map((node) => (node.kind === "course" ? node.listing : "")),
  );
  const named = group.map((node, index) =>
    node.kind === "course"
      ? (listings[index] ?? node.listing)
      : words.condition(node),
  );
  if (named.length === 1) {
    return named[0] ?? "";
  }
  const kept =
    named.length > shownOptions + 1 ? named.slice(0, shownOptions) : named;
  const rest = named.length - kept.length;
  const options = new Intl.ListFormat(words.locale, {
    type: "disjunction",
  }).format(rest === 0 ? kept : [...kept, words.others[rest] ?? ""]);
  return fillTemplate(words.oneOf, { options });
}

/**
 * What a row still needs on one line, such as "MATH 222 and one of CHEM
 * 116, 327, or 329 (and 1 more)": single courses first, then at most one
 * choice, so no comma can be read as joining two choices, and the rest
 * counted in brackets. It wraps, never cut short.
 */
export function needsWords(
  groups: readonly (readonly Requirement[])[],
  words: NeedsWords,
): string {
  const singles = groups.filter((group) => group.length === 1);
  const choices = groups.filter((group) => group.length > 1);
  const named = singles.slice(0, shownSingles);
  const choice = choices[0];
  if (named.length < shownSingles && choice !== undefined) {
    named.push(choice);
  }
  const rest = groups.length - named.length;
  const list = new Intl.ListFormat(words.locale, {
    type: "conjunction",
  }).format(named.map((group) => groupWords(group, words)));
  return rest === 0 ? list : `${list} ${words.andMore[rest] ?? ""}`;
}
