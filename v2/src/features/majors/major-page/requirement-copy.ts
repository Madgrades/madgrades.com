import {
  formatAndList,
  formatList,
  formatOrList,
} from "../../../i18n/format.ts";
import { t } from "../../../i18n/i18n.ts";
import {
  asksForNumber,
  firstAsking,
  firstSentence,
} from "../../../domain/program/counted-lists.ts";
import type { CreditSpan } from "../../../domain/program/major.ts";
import {
  groupCodes,
  groupSummary,
  longestNamed,
  shortWords,
} from "./group-summary.ts";
import { majorPageMessages as m } from "./major-page.messages.ts";
import {
  isFootnote,
  type GroupSection,
  type PageEntry,
  type PageSection,
  type StatementSection,
} from "./major-sections.ts";

export const creditsText = ({ min, max }: CreditSpan): string =>
  t(m.credits, { min, max, same: min === max ? "yes" : "no" });

const ruleText = (group: GroupSection): string => {
  switch (group.rule.kind) {
    case "all":
      // "Take all of these" would hide a line's choice, so a group with
      // one counts its lines instead ("Take both"), each choice boxed.
      // One line of choices is a pick: "Pick one", never "Take all 1".
      return group.lines.length === 1 && (group.lines[0]?.length ?? 0) > 1
        ? t(m.ruleCourses, { count: 1 })
        : group.lines.some((line) => line.length > 1)
          ? t(m.ruleAllLines, { count: group.lines.length })
          : t(m.ruleAll, {
              count: group.lines.flat().flatMap((option) => option.courses)
                .length,
            });
    case "courses":
      return t(m.ruleCourses, { count: group.rule.count });
    case "credits":
      return t(m.ruleCredits, { count: group.rule.count });
    case "unstated":
      return t(m.ruleUnstated);
  }
};
/** Which rules on grades and residence the entries' words hold. */
export const shownLimits = (
  entries: readonly PageEntry[],
): "both" | "gpa" | "none" => {
  const words = entries.map((entry) => entry.sentence ?? "").join("\n");
  return !/\bgpa\b|\bgrade point average\b/i.test(words)
    ? "none"
    : /\bin[- ]residence\b|\bresidency\b|\btaken (?:on|at)\b/i.test(words)
      ? "both"
      : "gpa";
};
/** A rule line: the Guide's English sentence, then what the page adds. */
export interface Ask {
  readonly sentence: string | undefined;
  readonly rest: string;
}
/** Parts of one line, with a dot between them. */
export const joined = (...parts: readonly (string | undefined)[]) =>
  parts.filter((part) => part !== undefined).join(" \u00b7 ");
// Names such as "ART HIST (two required)", "Core courses, 9 credits",
// "2 semesters of Greek" and "Required courses" already say how many.
// "Phase One" doesn't.
const saysHowMany =
  /(?<!\bphase )\b(?:one|two|three|four|five|six|all|both)\b|\b\d+ (?:courses?|credits?|semesters?)\b|^required (?:\w+ ){0,3}courses?\b/i;
/** A list the Guide adds for information, which nobody has to take from. */
const forInformation = /^additional information$/i;
/** One line of choices, which says "One of these" itself. */
const isOneChoice = (entry: GroupSection): boolean =>
  entry.lines.length === 1 && entry.lines.flat().length > 1;
/** Whether nothing on the page says how much of a list is needed. */
const uncounted = (entry: GroupSection, section: PageSection): boolean =>
  entry.rule.kind === "unstated" &&
  entry.sentence === undefined &&
  // The credits beside a list are how much of it.
  entry.credits === undefined &&
  !isOneChoice(entry) &&
  !entry.option &&
  !entry.counted &&
  !saysHowMany.test(entry.heading ?? section.name ?? "") &&
  ![entry.heading, section.name].some((name) =>
    forInformation.test(name ?? ""),
  );
/**
 * Whether a section has several lists and says of none how many, as with
 * five languages of which one is needed: said once for all, not on each.
 */
export const uncountedLists = (section: PageSection): boolean => {
  const lists = section.entries.filter((entry) => entry.kind === "list");
  return lists.length > 1 && lists.every((entry) => uncounted(entry, section));
};
/** The line under a list's name: its rule or the Guide's words, and credits. */
export const askOf = (entry: GroupSection, section: PageSection): Ask => {
  const silent =
    entry.rule.kind === "unstated" &&
    (entry.lines.flat().length === 1 ||
      !uncounted(entry, section) ||
      uncountedLists(section));
  const credits =
    entry.credits === undefined ||
    entry.sentence?.includes(creditsText(entry.credits)) === true ||
    (entry.rule.kind === "credits" &&
      entry.rule.count === entry.credits.min &&
      entry.credits.min === entry.credits.max)
      ? undefined
      : creditsText(entry.credits);
  return {
    sentence: entry.sentence,
    rest: joined(
      entry.sentence !== undefined || silent ? undefined : ruleText(entry),
      credits,
    ),
  };
};
/** A list's own name, or undefined; `english` is false for one of ours. */
export const listName = (
  entry: PageEntry,
): { readonly text: string; readonly english: boolean } | undefined =>
  entry.kind === "list" && entry.alsoNeeded
    ? {
        text: t(m.alsoNeeded, { count: entry.lines.length }),
        english: false,
      }
    : entry.heading === undefined
      ? undefined
      : { text: entry.heading, english: true };
/** How many options stand under the statement at `index`. */
export const optionsText = (
  entries: PageSection["entries"],
  index: number,
): string => {
  const after = entries.slice(index + 1).filter((entry) => !isFootnote(entry));
  const end = after.findIndex(
    (entry) => entry.kind !== "list" || !entry.option,
  );
  return t(m.optionCount, {
    count: (end === -1 ? after : after.slice(0, end)).filter(
      (entry) => entry.heading !== undefined,
    ).length,
  });
};

/** The Guide's own words, in the tag the page marks as English. */
export const english = (text: string) => `<1>${text}</1>`;

/** Most courses that tell two lines of the overview apart. */
const tellingCourses = 3;
/** The first choices of a list, for a line that reads like another's. */
export const firstCourses = (group: GroupSection): string => {
  // A choice in words is the first of its list in the Guide.
  const codes = [...group.notes.map(english), ...groupCodes(group)];
  return codes.length > tellingCourses
    ? formatList([...codes.slice(0, tellingCourses), "\u2026"])
    : formatList(codes);
};

const summaryText = (group: GroupSection): string => {
  const summary = groupSummary(group);
  switch (summary.kind) {
    case "listed":
      return formatAndList(summary.codes);
    case "all":
      return t(m.summaryAll, { count: summary.count });
    case "allLines":
      return t(m.summaryAllLines, { count: summary.count });
    case "pick":
      return summary.pairs
        ? t(m.summaryPickOptions, {
            count: summary.count,
            total: summary.total,
          })
        : t(m.summaryPick, { count: summary.count, total: summary.total });
    case "credits":
      return summary.total === undefined
        ? t(m.summaryCreditsListed, { count: summary.count })
        : t(summary.choices ? m.summaryCreditsOptions : m.summaryCredits, {
            count: summary.count,
            total: summary.total,
          });
    case "either":
      return formatOrList(summary.codes);
    case "sentence":
      return summary.text;
    case "names":
      return t(m.summaryNames, {
        courses: summary.choice
          ? formatOrList(summary.codes)
          : formatAndList(summary.codes),
      });
    case "oneOf":
      return t(m.summaryOneOf, {
        count: summary.total,
        pairs: summary.pairs ? "yes" : "no",
      });
    case "counts":
      return t(m.summaryCounts, {
        count: summary.total,
        pairs: summary.pairs ? "yes" : "no",
      });
    case "seeList":
      return t(m.summarySeeText);
  }
};
/** Words with the credits beside them, "Genetics Depth (9 credits)". */
const withCredits = (
  words: string,
  credits: CreditSpan | undefined,
): string => {
  const text = credits === undefined ? undefined : creditsText(credits);
  return text === undefined || words.includes(text)
    ? words
    : `${words} (${text})`;
};

/** Most names of a run of statements the overview repeats. */
const namesAtMost = 10;

/**
 * The one line of the overview for statements in a row: what they are under
 * and their names, each with its credits ("Genetics Depth (9 credits),
 * Genetics Breadth (6 credits)"), or the first that asks for something, and
 * whether there is more. It doesn't count the rest: some are limits, or
 * alternatives of which one is needed. `named` is as in `overviewText`.
 */
export const runText = (
  statements: readonly StatementSection[],
  named = false,
): string => {
  const asking = statements.filter((statement) => statement.asks);
  const names = [...new Set(asking.flatMap(({ heading }) => heading ?? []))];
  const first =
    asking.find(
      ({ sentence, heading }) =>
        heading !== undefined ||
        shortWords(firstSentence(sentence ?? "")) !== undefined,
    ) ??
    asking[0] ??
    statements[0];
  if (first === undefined) {
    return "";
  }
  /** Says so when the line leaves out one that asks for something. */
  const more = (said: (statement: StatementSection) => boolean) =>
    asking.every((statement) => statement === first || said(statement))
      ? undefined
      : t(m.summaryMoreBelow);
  const nameWithCredits = (name: string): string =>
    asking
      .filter(({ heading }) => heading === name)
      .reduce((words, { credits }) => withCredits(words, credits), name);
  if (names.length < 2) {
    // "Electives, 9 credits" and what they are, in one line.
    const same = asking.filter(
      ({ heading }) => heading !== undefined && heading === first.heading,
    );
    const text = joined(
      ...(same.length > 0 ? same : [first]).map((statement) =>
        overviewText(
          statements,
          statement,
          statements.indexOf(statement),
          named || statement.heading !== undefined,
        ),
      ),
    );
    return joined(
      first.heading === undefined
        ? text
        : english(`${first.heading}: ${text.replace(/<\/?1>/g, "")}`),
      // Its name says enough of another requirement in the row.
      ...(first.heading === undefined ? names : []).map((name) =>
        english(nameWithCredits(name)),
      ),
      more(
        ({ heading }) =>
          heading !== undefined &&
          (first.heading === undefined || heading === first.heading),
      ),
    );
  }
  const shown = names.slice(0, namesAtMost);
  const list = shown
    .map(nameWithCredits)
    .join(shown.some((name) => name.includes(",")) ? "; " : ", ");
  const intro =
    first.heading === undefined && first.sentence !== undefined
      ? shortWords(firstSentence(first.sentence))?.replace(/[.:]$/, "")
      : undefined;
  return joined(
    english(
      joined(
        intro === undefined ? undefined : withCredits(intro, first.credits),
        list,
      ),
    ),
    more(({ heading }) => shown.includes(heading ?? "")),
  );
};

/**
 * Words that say how much of a list to take, or name its course. Others over
 * rows with credits of their own only remark on them, and don't stand for
 * them: "Up to two courses may be applied to Certificate in Business Mgmt.".
 */
const asksOfList =
  /\b(?:complete|select|choose|taken?)\b|\b(?:is|are) required$|\bfrom$|\b\d{3}\b/i;

/**
 * What a long text with no name is about: its first sentence that asks for a
 * number, or its first, when short enough.
 */
const opening = (text: string): string | undefined => {
  const words = [firstAsking(text), firstSentence(text)].find(
    (sentence) => sentence !== undefined && sentence.length <= longestNamed,
  );
  return words === undefined ? undefined : english(words);
};

/**
 * A requirement's line of the overview, with the Guide's own sentence in a
 * <1> tag, which the page marks as English. `named` is whether a name or a
 * heading already stands before the line.
 */
export const overviewText = (
  entries: PageSection["entries"],
  entry: GroupSection | StatementSection,
  index: number,
  named: boolean,
): string => {
  const short =
    entry.sentence === undefined
      ? undefined
      : shortWords(
          // With no number to look for, its start says what it is about.
          entry.kind === "statement" && !entry.asks
            ? firstSentence(entry.sentence)
            : entry.sentence,
        );
  if (entry.kind === "list") {
    const text = summaryText(entry);
    return text === short
      ? joined(
          english(text),
          entry.lineCredits && !asksOfList.test(text)
            ? summaryText({ ...entry, sentence: undefined })
            : undefined,
        )
      : // The number is in words too long to repeat here.
        joined(
          text,
          asksForNumber(entry.sentence ?? "") ? t(m.summarySeeText) : undefined,
        );
  }
  const words =
    entry.offers === "alternatives"
      ? optionsText(entries, index)
      : entry.offers === "one"
        ? t(m.summaryPickOption)
        : entry.sentence === undefined
          ? undefined
          : short === undefined
            ? joined(
                named ? undefined : opening(entry.sentence),
                t(m.summarySeeText),
              )
            : english(short);
  return joined(
    words,
    entry.credits === undefined ? undefined : creditsText(entry.credits),
  );
};
