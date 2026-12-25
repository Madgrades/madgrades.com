import {
  laterStatus,
  type LaterRequirement,
} from "../../domain/prerequisites/later-requirement.ts";
import type { Requirement } from "../../domain/prerequisites/requirement.ts";
import { shortListings } from "../../domain/prerequisites/short-listings.ts";
import { fillTemplate } from "../../i18n/fill-template.ts";
import type { ChecklistProps, LaterLabels } from "./checklist-props.ts";

export interface NeedsWords {
  readonly locale: string;
  /** "one of {options}". */
  readonly oneOf: string;
  /** By count: "2 others", the last item of an "or" list. */
  readonly others: Readonly<Record<number, string>>;
  /** By count: "(and 2 more)", after the named groups. */
  readonly andMore: Readonly<Record<number, string>>;
  /** With `{name}`: "JOURN 202 at the same time". */
  readonly atSameTime: string;
  readonly condition: (node: Requirement) => string;
}

/** The words of a list of needs, from the island's props. */
export function needsWordsOf({
  labels,
  conditions,
  locale,
}: Pick<ChecklistProps, "labels" | "conditions" | "locale">): NeedsWords {
  return {
    locale,
    oneOf: labels.oneOf,
    others: labels.others,
    andMore: labels.andMore,
    atSameTime: labels.atSameTime,
    condition: (node) =>
      node.kind === "condition"
        ? (conditions[node.key]?.inline ?? node.key)
        : "",
  };
}

/** Single courses named before the rest are counted. */
const shownSingles = 3;
/** Options of one group named before the rest are counted. */
const shownOptions = 3;

/** Options joined with "or", the ones past the first few counted. */
function optionWords(
  options: readonly Requirement[],
  words: NeedsWords,
): string {
  const listings = shortListings(
    options.map((node) => (node.kind === "course" ? node.listing : "")),
  );
  const named = options.map((node, index) => {
    if (node.kind !== "course") {
      return words.condition(node);
    }
    const name = listings[index] ?? node.listing;
    return node.timing === "with"
      ? fillTemplate(words.atSameTime, { name })
      : name;
  });
  const kept =
    named.length > shownOptions + 1 ? named.slice(0, shownOptions) : named;
  const rest = named.length - kept.length;
  return new Intl.ListFormat(words.locale, { type: "disjunction" }).format(
    rest === 0 ? kept : [...kept, words.others[rest] ?? ""],
  );
}

function groupWords(group: readonly Requirement[], words: NeedsWords): string {
  const options = optionWords(group, words);
  return group.length === 1 ? options : fillTemplate(words.oneOf, { options });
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

/** What a "Required for" row says under the course's title. */
export interface LaterRow {
  /** Drawn with a check or a half circle; "open" is plain. */
  readonly state: "met" | "partial" | "open";
  readonly text: string;
  /** The Guide's words, after `text`, in English on every page. */
  readonly quote?: string;
}

/**
 * A row's line: the Guide's words when one line can't say truthfully what
 * else the course requires, or else whether the student meets it or still
 * needs something, as if they had taken the page's course.
 */
export function laterRow(
  requirement: LaterRequirement,
  courseKey: string,
  ticks: ReadonlySet<string>,
  labels: LaterLabels,
  words: NeedsWords,
): LaterRow {
  if (requirement.kind === "words") {
    return requirement.text === undefined
      ? { state: "open", text: labels.noWords }
      : { state: "open", text: labels.words, quote: requirement.text };
  }
  const status = laterStatus(requirement, courseKey, ticks);
  if (status.kind === "met") {
    return { state: "met", text: labels.met };
  }
  if (status.groups.length === 0) {
    return { state: "open", text: labels.none };
  }
  const needs = needsWords(status.groups, words);
  const { otherWays } = status;
  const also =
    otherWays.kind === "none"
      ? fillTemplate(labels.also, { needs })
      : otherWays.kind === "unnamed"
        ? fillTemplate(labels.alsoOtherWays, { needs })
        : fillTemplate(labels.alsoInstead, {
            needs,
            ways: optionWords(otherWays.ways, words),
          });
  return {
    state: status.kind,
    text: status.kind === "partial" ? `${labels.partly} · ${also}` : also,
  };
}
