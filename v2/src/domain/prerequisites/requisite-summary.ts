import { listingSubject } from "./checklist.ts";
import {
  isLeaf,
  type Condition,
  type Requirement,
  type RequirementLeaf,
} from "./requirement.ts";

/** One thing a summary names: a course or a condition. */
export type SummaryOption =
  | { readonly kind: "course"; readonly listing: string }
  | { readonly kind: "condition"; readonly condition: Condition };

/**
 * One part of a summary's sentence. Every clause of a way is needed:
 * "COMP SCI 300", "one of MATH 320, 340 or 341", or, for a group of
 * alternative sets of courses the sentence can't spell out, how many.
 */
export type SummaryClause =
  | { readonly kind: "one"; readonly option: SummaryOption }
  | {
      readonly kind: "one-of";
      /** The first options, in the Guide's order. */
      readonly options: readonly SummaryOption[];
      /** How many more the sentence leaves out. */
      readonly more: number;
      /** The subject every option is in, when they are all courses of one. */
      readonly subject: string | undefined;
    }
  | { readonly kind: "ways"; readonly count: number };

/**
 * A requirement as a sentence, in the Guide's "one of" style: the first way
 * to meet it, which needs every clause, and the other ways, each enough on
 * its own (a class standing, a declared program).
 */
export interface RequisiteSummary {
  readonly first: readonly SummaryClause[];
  readonly otherWays: readonly (readonly SummaryClause[])[];
}

/** Options a "one of" clause names before "or N more". */
const shownOptions = 3;

function option(leaf: RequirementLeaf): SummaryOption {
  return leaf.kind === "course"
    ? { kind: "course", listing: leaf.listing }
    : { kind: "condition", condition: leaf.condition };
}

function oneOf(leaves: readonly RequirementLeaf[]): SummaryClause {
  // A list one longer than the limit shows whole, since "or 1 more" is no
  // shorter than the course it hides.
  const shown =
    leaves.length <= shownOptions + 1 ? leaves.length : shownOptions;
  const subjects = new Set(
    leaves.map((leaf) =>
      leaf.kind === "course" ? listingSubject(leaf.listing) : "",
    ),
  );
  const [subject] = subjects;
  return {
    kind: "one-of",
    options: leaves.slice(0, shown).map(option),
    more: leaves.length - shown,
    subject: subjects.size === 1 && subject !== "" ? subject : undefined,
  };
}

/** The clauses of one way to meet a requirement: each of them is needed. */
function clauses(node: Requirement): readonly SummaryClause[] {
  if (isLeaf(node)) {
    return [{ kind: "one", option: option(node) }];
  }
  if (node.kind === "all") {
    return node.parts.flatMap(clauses);
  }
  if (node.parts.every(isLeaf)) {
    return [oneOf(node.parts)];
  }
  return [{ kind: "ways", count: node.parts.length }];
}

/**
 * A requirement's summary. A top-level choice between ways reads as its
 * first way through courses, then "or instead" the others in the Guide's
 * order, as the page's boxes show them; any other requirement is one way.
 */
export function requisiteSummary(tree: Requirement): RequisiteSummary {
  if (tree.kind === "any" && !tree.parts.every(isLeaf)) {
    const main = tree.parts.find((part) => !isLeaf(part));
    return {
      first: main === undefined ? [] : clauses(main),
      otherWays: tree.parts.filter((part) => part !== main).map(clauses),
    };
  }
  return { first: clauses(tree), otherWays: [] };
}

/**
 * Listings shortened as the Guide prints a list: a listing in the same
 * subject as the one before it shows only its number, so `COMP SCI 300,
 * COMP SCI 320` reads `COMP SCI 300, 320`.
 */
export function shortListings(listings: readonly string[]): readonly string[] {
  return listings.map((listing, index) => {
    const before = listings[index - 1];
    const subject = listingSubject(listing);
    return before !== undefined &&
      subject !== "" &&
      listingSubject(before) === subject
      ? listing.slice(subject.length + 1)
      : listing;
  });
}

/** The listings a summary names, each once, in order. */
export function summaryListings(summary: RequisiteSummary): readonly string[] {
  const listings = new Set<string>();
  for (const clause of [summary.first, ...summary.otherWays].flat()) {
    const options =
      clause.kind === "one"
        ? [clause.option]
        : clause.kind === "one-of"
          ? clause.options
          : [];
    for (const item of options) {
      if (item.kind === "course") {
        listings.add(item.listing);
      }
    }
  }
  return [...listings];
}
