import {
  isLeaf,
  type Requirement,
  type RequirementLeaf,
} from "../../../domain/prerequisites/requirement.ts";
import {
  shortListings,
  type RequisiteSummary,
  type SummaryClause,
  type SummaryOption,
} from "../../../domain/prerequisites/requisite-summary.ts";
import { formatAndList, formatOrList } from "../../../i18n/format.ts";
import { t } from "../../../i18n/i18n.ts";
import { conditionCopy } from "../prerequisites-page/checklist-props.ts";
import { requisiteCopyMessages as m } from "./requisite-copy.messages.ts";

/**
 * A condition's label in the middle of a sentence: its first letter in
 * lower case, unless the word is an initialism such as `QR`.
 */
function inSentence(label: string): string {
  const second = label.charAt(1);
  return second !== "" && second === second.toLowerCase()
    ? label.charAt(0).toLowerCase() + label.slice(1)
    : label;
}

/** The options' words, with listings shortened as the Guide prints lists. */
function optionWords(options: readonly SummaryOption[]): string[] {
  const listings = shortListings(
    options.map((option) => (option.kind === "course" ? option.listing : "")),
  );
  return options.map((option, index) =>
    option.kind === "course"
      ? (listings[index] ?? option.listing)
      : inSentence(conditionCopy(option.condition).label),
  );
}

function clauseWords(clause: SummaryClause): string {
  switch (clause.kind) {
    case "one":
      return optionWords([clause.option])[0] ?? "";
    case "one-of": {
      // A long choice names its first options and counts the rest, so a
      // student sees real courses to look up, not just a number.
      const words = optionWords(clause.options);
      const options = formatOrList(
        clause.more === 0
          ? words
          : [...words, t(m.others, { count: clause.more })],
      );
      return clause.more > 0 && clause.subject !== undefined
        ? t(m.oneSubjectCourseOf, { subject: clause.subject, options })
        : t(m.oneOf, { options });
    }
    case "ways":
      return t(m.ways, { count: clause.count });
  }
}

/** A line of the requisites summary: a sentence, or a short list. */
export type SummaryLine =
  | { readonly kind: "text"; readonly text: string }
  | {
      readonly kind: "list";
      readonly lead: string;
      readonly items: readonly string[];
    };

/** Clauses a sentence holds before the summary turns into a list. */
const sentenceClauses = 2;

/**
 * A requirement as lines in the Guide's style: "Requisites: one of COMP SCI
 * 300 or 320, and one MATH course." When it mixes more than that, or holds
 * a choice between sets, it's a short list under "You need all of these:"
 * instead, so "and" and "or" never blur. Other ways the Guide accepts
 * follow: "Or instead: graduate/professional standing."
 */
export function summaryLines(
  summary: RequisiteSummary | undefined,
): readonly SummaryLine[] {
  if (summary === undefined || summary.first.length === 0) {
    return [{ kind: "text", text: t(m.none) }];
  }
  const listed =
    summary.first.length > sentenceClauses ||
    summary.first.some((clause) => clause.kind === "ways");
  // Other ways are spelled out when the words can't blur "and" with "or":
  // each is one thing, such as a standing, or there is only one, such as
  // "A A E 636 and 637". Others are counted, as the rows show them.
  const plain = (clauses: readonly SummaryClause[]) =>
    clauses.every((clause) => clause.kind === "one");
  // Courses a way needs all of read as the Guide prints them: "ECON 101
  // and 102".
  const way = (clauses: readonly SummaryClause[]) =>
    formatAndList(
      clauses.every((clause) => clause.kind === "one")
        ? optionWords(clauses.map((clause) => clause.option))
        : clauses.map(clauseWords),
    );
  const spelled =
    (summary.otherWays.length <= 2 &&
      summary.otherWays.every(
        (clauses) => clauses.length === 1 && plain(clauses),
      )) ||
    (summary.otherWays.length === 1 &&
      summary.otherWays.every(
        (clauses) => clauses.length <= 2 && plain(clauses),
      ));
  const first: SummaryLine = listed
    ? {
        kind: "list",
        lead: t(m.listLead),
        items: summary.first.map(clauseWords),
      }
    : { kind: "text", text: t(m.summary, { requisites: way(summary.first) }) };
  return [
    first,
    ...(summary.otherWays.length === 0
      ? []
      : [
          {
            kind: "text" as const,
            text: spelled
              ? t(m.otherWays, {
                  ways: formatOrList(summary.otherWays.map(way)),
                })
              : t(m.otherWaysCount, { count: summary.otherWays.length }),
          },
        ]),
  ];
}

/** How many courses list a course as a requisite, and in how many subjects. */
export function requiredForSentence(
  code: string,
  count: number,
  subjects: number,
  /** The Guide's academic year, such as 2026-27, when the page has one. */
  year: string | undefined,
): string {
  return count > 0
    ? t(m.requiredFor, { code, count, subjects })
    : year === undefined || year === ""
      ? t(m.requiredForNoneNoYear, { code })
      : t(m.requiredForNone, { code, year });
}

/** Options a group's row names before it's only counted. */
const groupOptions = 4;

function leafOption(leaf: RequirementLeaf): SummaryOption {
  return leaf.kind === "course"
    ? { kind: "course", listing: leaf.listing }
    : { kind: "condition", condition: leaf.condition };
}

/**
 * A group's words as one row inside a requisites box, such as "One of:
 * MATH 211, 221 or 217" or "All of: ECON 101 and 102"; a long or mixed
 * group is named by what it holds, and the row opens to it.
 */
export function groupLabel(node: Requirement): string {
  if (isLeaf(node)) {
    return optionWords([leafOption(node)])[0] ?? "";
  }
  const leaves = node.parts.filter(isLeaf);
  const plain = leaves.length === node.parts.length;
  if (node.kind === "any") {
    return plain && leaves.length <= groupOptions
      ? t(m.groupOneOf, {
          options: formatOrList(optionWords(leaves.map(leafOption))),
        })
      : plain
        ? t(m.groupOneOf, {
            options: formatOrList([
              ...optionWords(leaves.slice(0, groupOptions - 1).map(leafOption)),
              t(m.others, { count: leaves.length - (groupOptions - 1) }),
            ]),
          })
        : t(m.groupSets, { count: node.parts.length });
  }
  return plain && leaves.length <= groupOptions
    ? t(m.groupAllOf, {
        items: formatAndList(optionWords(leaves.map(leafOption))),
      })
    : t(m.groupAll, { count: node.parts.length });
}
