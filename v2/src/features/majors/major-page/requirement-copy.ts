import { formatAndList, formatOrList } from "../../../i18n/format.ts";
import { t } from "../../../i18n/i18n.ts";
import type { CreditSpan } from "../../../domain/program/major.ts";
import { groupSummary, longestSentence } from "./group-summary.ts";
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
/** The line under a list's name: its rule or the Guide's words, and credits. */
export const askOf = (
  entry: GroupSection,
  section: string | undefined,
): Ask => {
  const silent =
    entry.rule.kind === "unstated" &&
    (entry.option ||
      entry.lines.flat().length === 1 ||
      saysHowMany.test(entry.heading ?? section ?? ""));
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
/**
 * Lists of one course each with nothing on how many, such as five languages
 * of which one is needed: said once for the section, not on each.
 */
export const oneCourseLists = (section: PageSection): boolean =>
  section.entries.length > 1 &&
  section.entries.every(
    (entry) =>
      entry.kind === "list" &&
      !entry.option &&
      entry.rule.kind === "unstated" &&
      entry.sentence === undefined &&
      entry.lines.flat().length === 1,
  );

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
      return t(m.summaryNames, { courses: formatAndList(summary.codes) });
    case "counts":
      return t(m.summaryCounts, {
        count: summary.total,
        pairs: summary.pairs ? "yes" : "no",
      });
    case "seeList":
      return t(m.summarySeeList);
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
  if (entry.kind === "list") {
    const text = summaryText(entry);
    return text === entry.sentence ? english(text) : text;
  }
  const words =
    entry.offers === "alternatives"
      ? optionsText(entries, index)
      : entry.offers === "one"
        ? t(m.summaryPickOption)
        : entry.sentence === undefined
          ? undefined
          : entry.sentence.length > longestSentence
            ? t(m.summarySeeList)
            : english(entry.sentence);
  return joined(
    words,
    entry.credits === undefined ? undefined : creditsText(entry.credits),
  );
};
