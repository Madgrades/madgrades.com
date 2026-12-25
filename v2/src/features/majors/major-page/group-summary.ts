import { askingWords } from "../../../domain/program/counted-lists.ts";
import { guideText } from "../../../domain/program/guide-text.ts";
import type { GroupSection } from "./major-sections.ts";

/** One line of the overview: what a group asks for, in a few words. */
export type GroupSummary =
  /** Every course, named: "MATH 221 and MATH 222". */
  | { readonly kind: "listed"; readonly codes: readonly string[] }
  /** Every course, too many to name: "All 9 courses". */
  | { readonly kind: "all"; readonly count: number }
  /** Every line, some of them a choice: "Take both". */
  | { readonly kind: "allLines"; readonly count: number }
  /** Some of the options: "1 of 5 courses", or options when some are pairs. */
  | {
      readonly kind: "pick";
      readonly count: number;
      readonly total: number;
      readonly pairs: boolean;
    }
  /** Credits from a list: "12 credits from 60 courses"; no total with ranges. */
  | {
      readonly kind: "credits";
      readonly count: number;
      readonly total: number | undefined;
      /** Whether some of its rows are a choice, or courses together. */
      readonly choices: boolean;
    }
  /** A choice of one from a few: "MATH 221 or MATH 211". */
  | { readonly kind: "either"; readonly codes: readonly string[] }
  /** The Guide's own words, when short: "Complete two courses from:". */
  | { readonly kind: "sentence"; readonly text: string }
  /** What a list with no stated rule names: "the catalog lists PSYCH 202". */
  | {
      readonly kind: "names";
      readonly codes: readonly string[];
      /** Whether they are one row's choices: "MATH 431 or MATH 309". */
      readonly choice: boolean;
    }
  /** One row of more choices than that: "one of 6 courses". */
  | { readonly kind: "oneOf"; readonly total: number; readonly pairs: boolean }
  | {
      readonly kind: "counts";
      readonly total: number;
      readonly pairs: boolean;
    }
  /** Only a range of course numbers, or rows we show as the catalog's text. */
  | { readonly kind: "seeList" };

/** Most courses the overview names before it counts them instead. */
const namedAtMost = 4;

/** Longest sentence of the Guide's the overview repeats. */
const longestSentence = 180;

/** The same for several requirements with a name each, quicker to scan. */
export const longestNamed = 240;

/** Longest text one sentence can stand for. */
const longestText = 600;

/** Whether a text is too long, or has too many parts, for the overview. */
const isLongText = (text: string): boolean =>
  text.length > longestText ||
  text.includes("\n") ||
  (text.length > longestSentence && guideText(text).length > 1);

/**
 * The Guide's words when they are short, or else the sentences of them that
 * ask for a number of courses or credits; undefined when those are long too.
 * Of a text with lists it repeats nothing: one line would hide the rest.
 */
export function shortWords(sentence: string): string | undefined {
  if (isLongText(sentence)) {
    return undefined;
  }
  // A sentence the Guide's table cut off starts with "\u2026".
  const whole = sentence.startsWith("\u2026") ? [] : [sentence];
  const asks = askingWords(sentence);
  const named = asks.split(": ").length > 2;
  return [...whole, asks, sentence].find(
    (words) =>
      words !== "" &&
      words.length <=
        (named && words === asks ? longestNamed : longestSentence),
  );
}

/** The code of each course a list names, in its order. */
export const groupCodes = (group: GroupSection): readonly string[] =>
  group.lines
    .flat()
    .flatMap((option) =>
      option.courses.map((course) => course.codes[0] ?? course.listing),
    );

export function groupSummary(group: GroupSection): GroupSummary {
  const options = group.lines.flat();
  const pairs = options.some((option) => option.courses.length > 1);
  const codes = groupCodes(group);
  switch (group.rule.kind) {
    case "all": {
      // One line of choices is a pick, never "All 1 parts".
      if (group.lines.length === 1 && options.length > 1) {
        return { kind: "pick", count: 1, total: options.length, pairs };
      }
      if (group.lines.some((line) => line.length > 1)) {
        return { kind: "allLines", count: group.lines.length };
      }
      return codes.length <= namedAtMost
        ? { kind: "listed", codes }
        : { kind: "all", count: codes.length };
    }
    case "courses":
      if (
        group.rule.count === 1 &&
        !pairs &&
        group.notes.length === 0 &&
        codes.length <= namedAtMost
      ) {
        return { kind: "either", codes };
      }
      return {
        kind: "pick",
        count: group.rule.count,
        // "Pick 2" is of the lines, each of them one course to take.
        total:
          (group.rule.count === 1 ? options.length : group.lines.length) +
          group.notes.length,
        // "AP Biology score of 4" is an option, and no course.
        pairs: pairs || group.notes.length > 0,
      };
    case "credits":
      return {
        kind: "credits",
        count: group.rule.count,
        // A range, such as any COMP SCI course 400 to 679, has no count.
        total:
          options.length === 0 || group.ranges.length > 0
            ? undefined
            : group.lines.length,
        choices: pairs || options.length > group.lines.length,
      };
    case "unstated": {
      const words =
        group.sentence === undefined ? undefined : shortWords(group.sentence);
      if (words !== undefined) {
        return { kind: "sentence", text: words };
      }
      if (codes.length === 0) {
        return { kind: "seeList" };
      }
      if (group.lines.length === 1 && options.length > 1) {
        return !pairs && codes.length <= namedAtMost
          ? { kind: "names", codes, choice: true }
          : { kind: "oneOf", total: options.length, pairs };
      }
      // "MATH 221 or 211" or a pair would lose its "or" or "with" in a list,
      // unless the pair is all there is.
      return codes.length <= namedAtMost &&
        (options.length === codes.length || options.length === 1) &&
        group.lines.every((line) => line.length === 1)
        ? { kind: "names", codes, choice: false }
        : { kind: "counts", total: options.length, pairs };
    }
  }
}
