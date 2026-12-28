import { quantity } from "./counted-lists.ts";
import { cleaned } from "./guide-text.ts";
import type { RequirementGroup, RequirementLine } from "./major.ts";

/** The longest label that can be a name. */
export const longestName = 60;

/** "Select one of the following: AP Biology score of 4": a choice in words. */
const pickOrWords =
  /^((?:complete|select|choose|take) (?:at least )?one (?:of the following|option)): (\S.*[^.])$/i;

/**
 * Puts a choice that is no course among the others. The Guide prints it as
 * their first row, and the data at the end of the label over them.
 */
function withChoiceInWords(group: RequirementGroup): RequirementGroup {
  const [, pick, words] = pickOrWords.exec(group.label) ?? [];
  return pick === undefined ||
    words === undefined ||
    words.length > longestName ||
    group.rule.kind !== "unstated" ||
    !hasRows(group)
    ? group
    : {
        ...group,
        label: `${pick}:`,
        rule: { kind: "courses", count: 1 },
        lines: [
          { ownCredits: false, options: [{ listings: [], title: words }] },
          ...group.lines,
        ],
      };
}

/** A label that is the rest of an alternative, such as `or E C E/ Ethics…`. */
const alternativeWords = /^or\b|\/$/i;

/** "Select one of the following:" and no word more. */
export const plainPick =
  /^(?:complete|select|choose|take) (?:at least )?one of the following:?$/i;

const isAlternative = (text: string) =>
  alternativeWords.test(text) &&
  text.length <= longestName &&
  !quantity.test(text);

export const hasRows = (group: RequirementGroup) =>
  group.lines.length > 0 || group.ranges.length > 0;

/**
 * Splits off the rows after a "Select one: 5-9" list. The choices have no
 * credits of their own, since they stand beside the rule; a row with credits
 * is the next requirement, which the data runs into the list. Where every
 * row has credits, "Select one of the following" over a first row that is
 * itself a choice is about that row: `CHEM 103 or 104 or 109`, then COMP SCI
 * 220 and PHYSICS 202, which are needed too.
 */
function withoutLaterRows(group: RequirementGroup): RequirementGroup[] {
  const pickRow =
    group.lines.length > 1 &&
    (group.lines[0]?.options.length ?? 0) > 1 &&
    group.lines.every((line) => line.ownCredits) &&
    plainPick.test(group.label);
  const end = pickRow
    ? 1
    : group.credits === undefined ||
        (group.rule.kind !== "courses" && group.rule.kind !== "credits")
      ? -1
      : group.lines.findIndex((line) => line.ownCredits);
  if (end <= 0 || !group.lines.slice(end).every((line) => line.ownCredits)) {
    return [group];
  }
  return [
    { ...group, lines: group.lines.slice(0, end), ranges: [] },
    {
      ...group,
      label: "",
      rule: { kind: "unstated" },
      credits: undefined,
      lines: group.lines.slice(end),
    },
  ];
}

/** A row that goes on in the next one: "Area Technical Electives AND". */
const goesOn = /\band$/i;

/** Puts the rows on each side of an "or" or an "and" back together. */
function joined(groups: readonly RequirementGroup[]): RequirementGroup[] {
  const out: RequirementGroup[] = [];
  for (const group of groups) {
    const label = cleaned(group.label);
    const previous = out.at(-1);
    if (previous?.section === group.section) {
      if (
        goesOn.test(previous.label) &&
        !hasRows(previous) &&
        !hasRows(group) &&
        previous.credits === undefined
      ) {
        // The credits beside the second half are for both.
        out[out.length - 1] = {
          ...group,
          number: previous.number,
          label: `${previous.label} ${label}`,
        };
        continue;
      }
      const lastLine = previous.lines.at(-1);
      const [firstLine, ...rest] = group.lines;
      if (
        /^or$/i.test(label) &&
        lastLine !== undefined &&
        firstLine !== undefined
      ) {
        // An "or" on a row of its own joins the row above it to the one below.
        out[out.length - 1] = {
          ...previous,
          lines: [
            ...previous.lines.slice(0, -1),
            {
              ...lastLine,
              options: [...lastLine.options, ...firstLine.options],
            },
            ...rest,
          ],
          ranges: [...previous.ranges, ...group.ranges],
        };
        continue;
      }
      if (hasRows(previous) && hasRows(group) && isAlternative(label)) {
        out[out.length - 1] = {
          ...previous,
          // "All" was said of the rows before the "or".
          rule:
            previous.rule.kind === "all" ? { kind: "unstated" } : previous.rule,
          lines: [...previous.lines, ...group.lines],
          ranges: [...previous.ranges, ...group.ranges],
        };
        continue;
      }
    }
    out.push({ ...group, label });
  }
  return out;
}

/**
 * Whether a label names a row's course, by number alone: "MATH 309 and 431"
 * names MATH/STAT 431 too.
 */
function namesCourseOf(label: string, line: RequirementLine): boolean {
  const numbers = new Set(label.match(/\b\d{3}\b/g));
  return line.options.some((option) =>
    option.listings.some((listing) => numbers.has(listing.slice(-3))),
  );
}

/**
 * Puts a note over the rows it is about. The Guide prints "MATH 390 will only
 * count once" under MATH 390, and the data as the label of the rows after it.
 * So it is about the last rows before it that it names; the rows above those,
 * such as MATH 321, are a list of their own.
 */
function withNotesAbove(
  groups: readonly RequirementGroup[],
): readonly RequirementGroup[] {
  const out: RequirementGroup[] = [];
  for (const group of groups) {
    const previous = out.at(-1);
    const named = (line: RequirementLine) => namesCourseOf(group.label, line);
    const start =
      (previous?.lines.findLastIndex((line) => !named(line)) ?? -1) + 1;
    if (
      previous?.label === "" &&
      previous.section === group.section &&
      group.rule.kind === "unstated" &&
      hasRows(group) &&
      start < previous.lines.length &&
      // "Pick two" is of the whole list, so only one with no rule comes apart.
      (start === 0 || previous.rule.kind === "unstated") &&
      !group.lines.some(named)
    ) {
      const above = { ...previous, lines: previous.lines.slice(0, start) };
      out.splice(
        -1,
        1,
        ...(hasRows(above) ? [above] : []),
        {
          ...previous,
          label: group.label,
          lines: previous.lines.slice(start),
          ranges: [],
        },
        { ...group, label: "" },
      );
    } else {
      out.push(group);
    }
  }
  return out;
}

/** The groups with the rows and labels the PDF's tables broke up put right. */
export const repairedGroups = (
  groups: readonly RequirementGroup[],
): readonly RequirementGroup[] =>
  withNotesAbove(joined(groups).map(withChoiceInWords)).flatMap(
    withoutLaterRows,
  );
