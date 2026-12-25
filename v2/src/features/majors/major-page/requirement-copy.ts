import {
  formatAndList,
  formatList,
  formatOrList,
} from "../../../i18n/format.ts";
import { t } from "../../../i18n/i18n.ts";
import {
  asksForNumber,
  firstSentence,
} from "../../../domain/program/counted-lists.ts";
import type { CreditSpan } from "../../../domain/program/major.ts";
import { groupCodes, groupSummary, shortWords } from "./group-summary.ts";
import { majorPageMessages as m } from "./major-page.messages.ts";
import type {
  GroupSection,
  PageSection,
  StatementSection,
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
/** A rule line: the Guide's English sentence, then what the page adds. */
export interface Ask {
  readonly sentence: string | undefined;
  readonly rest: string;
}
/** Parts of one line, with a dot between them. */
export const joined = (...parts: readonly (string | undefined)[]) =>
  parts.filter((part) => part !== undefined).join(" \u00b7 ");
// Names such as "ART HIST (two required)", "Core courses, 9 credits" and
// "Required courses" already say how many.
const saysHowMany =
  /\b(?:one|two|three|four|five|six|all|both)\b|\b\d+ (?:courses?|credits?)\b|^required (?:\w+ ){0,3}courses?\b/i;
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
  !forInformation.test(entry.heading ?? section.name ?? "");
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
/** How many options stand under the statement at `index`. */
export const optionsText = (
  entries: PageSection["entries"],
  index: number,
): string => {
  const after = entries.slice(index + 1);
  const end = after.findIndex(
    (entry) => entry.kind !== "list" || !entry.option,
  );
  return t(m.optionCount, {
    count: (end === -1 ? after : after.slice(0, end)).filter(
      (entry) => entry.heading !== undefined,
    ).length,
  });
};

/** Most courses that tell two lines of the overview apart. */
const tellingCourses = 3;
/** The first courses of a list, for a line that reads like another's. */
export const firstCourses = (group: GroupSection): string => {
  const codes = groupCodes(group);
  return codes.length > tellingCourses
    ? `${formatList(codes.slice(0, tellingCourses))}, \u2026`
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
        : t(m.summaryCredits, { count: summary.count, total: summary.total });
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
/**
 * A requirement's line of the overview, with the Guide's own sentence in a
 * <1> tag, which the page marks as English.
 */
export const overviewText = (
  entries: PageSection["entries"],
  entry: GroupSection | StatementSection,
  index: number,
): string => {
  const english = (text: string) => `<1>${text}</1>`;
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
      ? english(text)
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
            ? t(m.summarySeeText)
            : english(short);
  return joined(
    words,
    entry.credits === undefined ? undefined : creditsText(entry.credits),
  );
};
