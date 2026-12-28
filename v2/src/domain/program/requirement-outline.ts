import type {
  CourseRange,
  CreditSpan,
  GroupRule,
  RequirementGroup,
  RequirementLine,
} from "./major.ts";
import {
  asksForNumber,
  demand,
  quantity,
  withCounted,
} from "./counted-lists.ts";
import { cleaned } from "./guide-text.ts";
import { withFootnotes, withoutFootnotes } from "./requirement-footnotes.ts";
import { pathSections } from "./requirement-paths.ts";
import {
  hasRows,
  longestName,
  plainPick,
  repairedGroups,
} from "./requirement-rows.ts";
import {
  isSummary,
  summaryRows,
  type SummaryRow,
} from "./requirement-summary.ts";
import { sectionName, sentenceCase } from "./section-name.ts";

/** Something the Guide asks for in a sentence, with no courses of its own. */
export interface RequirementStatement {
  readonly kind: "statement";
  readonly number: number;
  /** The heading it stands under, such as `Chemistry`, or undefined. */
  readonly name: string | undefined;
  /** The Guide's own words, or undefined for a heading with credits only. */
  readonly sentence: string | undefined;
  readonly credits: CreditSpan | undefined;
  /** Whether it asks for something, rather than explaining: a rule or credits. */
  readonly asks: boolean;
  /**
   * What it says of the "Option 1", "Option 2" lists after it: that one is
   * needed, or only that they are alternatives, when the Guide's words for
   * how many didn't reach the data. Undefined when it offers none.
   */
  readonly offers: "one" | "alternatives" | undefined;
  /**
   * Whether it is a footnote about courses or rows listed elsewhere, whole
   * with their names: "MATH 320, MATH 340: Students may only earn...".
   */
  readonly footnote: boolean;
}

/** A list of courses the Guide prints, with what it says about them. */
export interface RequirementList {
  readonly kind: "list";
  readonly number: number;
  readonly name: string | undefined;
  /** The Guide's own words, when they say more than `rule` or it says none. */
  readonly sentence: string | undefined;
  readonly credits: CreditSpan | undefined;
  readonly rule: GroupRule;
  readonly lines: readonly RequirementLine[];
  readonly ranges: readonly CourseRange[];
  /** Whether it is, or belongs to, one of the options offered before it. */
  readonly option: boolean;
  /** Whether a sentence above it already says how many of its lists to take. */
  readonly counted: boolean;
  /**
   * Whether it is the rows after a choice with a name of its own, needed as
   * well: they have no name, and mustn't read as part of that choice.
   */
  readonly alsoNeeded: boolean;
}

/** The line that closes a table with its credits: `Total Credits 64-70`. */
export interface RequirementTotal {
  readonly kind: "total";
  readonly number: number;
  readonly name: undefined;
  /** The Guide's label, which may hold the number itself. */
  readonly sentence: string;
  readonly credits: CreditSpan | undefined;
}

/** The table that sums the major up, which names no courses. */
export interface RequirementSummary {
  readonly kind: "summary";
  readonly number: number;
  readonly name: undefined;
  readonly sentence: undefined;
  readonly credits: undefined;
  readonly rows: readonly SummaryRow[];
}

export type OutlineEntry =
  | RequirementStatement
  | RequirementList
  | RequirementTotal
  | RequirementSummary;

/** A run of the Guide's groups under one section heading. */
export interface OutlineSection {
  /** Undefined when the heading only says these are the requirements. */
  readonly name: string | undefined;
  /** Whether it looks like one of several paths a student picks between. */
  readonly path: boolean;
  /** Whether it holds the grades and residence the major asks for. */
  readonly limits: boolean;
  readonly entries: readonly OutlineEntry[];
}

/** Tables printed with a major that aren't what the major asks for. */
const notTheMajor =
  /^(?:\d+ )?(?:preparation for|planning for|preparatory|recommended|advising|cals |college requirements|graduate study|(?:admission|completion) requirements$)|\binterested in\b|\btry these\b/i;

const totalLabel = /^total credits(?:: ?\d+(?:-\d+)?)?$/i;

/** `Total Credits: Complete at least 120 credits.` sums up its neighbours. */
const totalName = /^total credits\b/i;

/** Sections of rules on grades and residence, not of courses to take. */
const limitsSection =
  /\bresiden(?:ce|cy)\b|\bquality of work\b|^graduation requirements$/i;

/** A label that is part of a table's row, such as `3-4 Asia` or `Present)`. */
const lowerStart = /^(?!or\b)[a-z]/;
const tableScraps =
  /^\d+(?:-\d+)?\s+(?!credits?\b|courses?\b|semesters?\b|advanced\b|additional\b)\S|\s\d{1,2}-\d{1,2}$|^[^(]*\)$|^(?:credits?|[\d\s.,\u2013-]*)$/i;

/**
 * How a label words its rule after a name: `Theory (complete one):`, or at
 * the label's end `(4 courses)`, `(all required)` or, after a dash, `one course`.
 */
const rulePhrase =
  /\s*\((?:complete|select|choose|take)\b[^)]*\)|(?:^|\s*[:\u2014\u2013-]+)\s*(?:complete|select|choose|take)\b.*$|\s*(?:\((?:[a-z\d]+ )?(?:required|minimum|courses?)\)|[\u2014\u2013]\s*[a-z\d]+ courses?)\s*:?$/is;

/** `Science Elective(s): If needed, complete…`: a name, then a sentence. */
const nameBefore = /^(?!Note\b)(\p{Lu}[^.:;\u2022\n]*): (?=\p{Lu}[^:]*[ .])/u;

/** `Group A: complete one course`, which asks and heads nothing. */
const namedAsk = /^\p{Lu}[^.:;(]*: (?:complete|select|choose|take)\b/iu;

/** `The Latin major requires 26 total credits from below`, a sentence. */
const majorRequires = /\brequires \d+\b/i;

/** A name that is a kind of course itself: `E C E 300-699`. */
const courseNumbers = /\b\d{3}\b/;

const asks =
  /^(?:and |prior to graduation, )?(?:complete|select|choose|take|students|must|every student|you|at least|at most|up to|additional credits|any|only|one elective|one of|all|(?:one|two|three|four|five|six|\d+) (?:courses?|credits?))\b/i;

/**
 * What may count but need not: `Up to three credits of… may be used`, or
 * `Students may only earn degree credit for MATH 320 or… 340, not both`, or
 * `Students may propose a course`, the exception to the rows before it.
 */
const allowance =
  /^(?:(?:up to|at most)\b.*\b(?:may|can)\b|students may (?:only|(?:also )?propose)\b)/is;

/**
 * A kind of course that counts: "Any ART course" after the listed Fine Arts
 * courses is one more way to meet them, and asks for nothing itself.
 */
const anyCourse = /^any\b/i;

const isAnyCourse = (entry: OutlineEntry): boolean =>
  entry.kind === "statement" &&
  entry.credits === undefined &&
  anyCourse.test(entry.sentence ?? "");

/** A line that adds to others, not a name: a bullet, "And one of", "Plus two". */
const note = /^(?:[\u2022*]|see\b|and one\b|plus\b)/i;

/** The words of a rule that says nothing beyond "how many of these". */
const plainWords = new Set(
  "and complete select choose chosen take one two three four five six seven eight nine ten all both of the following these from course courses option options class classes sequence sequences list listed below credits required".split(
    " ",
  ),
);

const optionLabel = /^option\s+[\dA-Z]\b/i;

const isScrap = (text: string) =>
  !asks.test(text) &&
  (lowerStart.test(text) || (tableScraps.test(text) && !quantity.test(text)));

/**
 * The end of a sentence the table broke off, marked as one, or undefined for
 * a scrap that says nothing: `credits`, `3-4` or a last word.
 */
const scrapText = (text: string): string | undefined =>
  (text.match(/\p{L}+/gu) ?? []).length > 1 ? `\u2026 ${text}` : undefined;

function isName(text: string): boolean {
  return (
    text !== "" &&
    text.length <= longestName &&
    !text.includes("\n") &&
    !asks.test(text) &&
    !majorRequires.test(text) &&
    !text.endsWith(".") &&
    !note.test(text) &&
    !isScrap(text)
  );
}

const withoutColon = (text: string) => text.replace(/\s*:\s*$/, "").trim();

/** What a label says after the name it starts with: `Complete all three`. */
function afterName(whole: string, name: string | undefined): string {
  if (name === undefined || !whole.startsWith(name)) {
    return whole;
  }
  const rest = whole
    .slice(name.length)
    .replace(/^[\s:\u2014\u2013-]+/, "")
    .replace(/^\(([^()]*)\)$/, "$1");
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** Whether the words say no more than `rule`: "Select 9 credits from the following:". */
function isPlain(words: string, rule: GroupRule): boolean {
  return (words.toLowerCase().match(/[a-z]+|\d+/g) ?? []).every(
    (word) =>
      plainWords.has(word) || ("count" in rule && Number(word) === rule.count),
  );
}

/** How many a list offers, to tell a rule that can't be about this list. */
function offered(group: RequirementGroup): number {
  return group.ranges.length > 0
    ? Infinity
    : group.lines.reduce((sum, line) => sum + line.options.length, 0);
}

/**
 * How much of a list to say it needs. A count the list can't be a choice for
 * ("5 of 2") is not said, and a count of every line is all of them.
 */
function ruleOf(group: RequirementGroup): GroupRule {
  const rule = group.rule;
  const lines = group.ranges.length > 0 ? Infinity : group.lines.length;
  if (rule.kind === "courses" && rule.count > 1 && rule.count === lines) {
    return { kind: "all" };
  }
  if (rule.kind === "courses" && rule.count >= offered(group)) {
    return { kind: "unstated" };
  }
  // All of one line of choices is one course. With no rule the line says
  // "One of these" itself: Mathematics' first row of electives is optional.
  if (
    (rule.kind === "all" || plainPick.test(group.label)) &&
    lines === 1 &&
    offered(group) > 1
  ) {
    return { kind: "courses", count: 1 };
  }
  // Credits "from" one course: the table's rows were cut short.
  if (rule.kind === "credits" && offered(group) < 2) {
    return { kind: "unstated" };
  }
  return rule;
}

/**
 * Whether a list is a choice whose own credits are known apart from its
 * neighbours': "Design, complete one: 3-4" has them beside its label, and
 * "Select one of the following" over `CHEM 103 or 104 or 109` on its one row.
 * Ten labs under a name ("Naval Laboratory") say nothing of choosing.
 */
function isChoice(group: RequirementGroup): boolean {
  const oneRow =
    group.lines.length === 1 && (group.lines[0]?.options.length ?? 0) > 1;
  return group.credits === undefined
    ? oneRow && plainPick.test(group.label)
    : oneRow || group.rule.kind === "courses" || group.rule.kind === "credits";
}

/** A section whose own name says its rows are needed. */
const requiredCourses = /^(?:additional )?required courses:?$/i;

/**
 * Whether a group is the table's next rows after a choice, which the Guide
 * prints with no label: DANCE 355 and 365 after "Design, complete one". Each
 * has credits of its own, so none of them is one more way to choose. Under
 * "Required courses" the list before it needn't be a choice: NAV SCI 101
 * after the "Naval Laboratory" list.
 */
function followsChoice(
  group: RequirementGroup,
  previous: RequirementGroup | undefined,
): boolean {
  return (
    previous?.section === group.section &&
    previous.label !== "" &&
    (isChoice(previous) || requiredCourses.test(group.section)) &&
    group.label === "" &&
    group.credits === undefined &&
    (group.rule.kind === "unstated" || group.rule.kind === "all") &&
    group.lines.length > 0 &&
    group.lines.every((line) => line.ownCredits)
  );
}

/** Whether another option follows in the section, so the two are choices. */
function hasLaterOption(
  groups: readonly RequirementGroup[],
  index: number,
): boolean {
  const section = groups[index]?.section;
  for (const later of groups.slice(index + 1)) {
    if (later.section !== section) {
      return false;
    }
    if (optionLabel.test(later.label)) {
      return true;
    }
  }
  return false;
}

const isBareName = (
  entry: OutlineEntry | undefined,
): entry is RequirementStatement & { readonly name: string } =>
  entry?.kind === "statement" &&
  entry.name !== undefined &&
  entry.sentence === undefined &&
  !entry.asks;

/** "Option 3" and what a label too long to be a heading says about it. */
function optionName(label: string): {
  readonly name: string;
  readonly sentence: string | undefined;
} {
  const whole = withoutColon(label);
  const name = isName(whole) ? whole : (optionLabel.exec(whole)?.[0] ?? whole);
  return {
    name,
    sentence: name === whole ? undefined : afterName(whole, name),
  };
}

/**
 * A major's requirements in the Guide's order and words, by section. It says
 * how many of a list are needed only where the Guide's label does.
 */
export function requirementOutline(
  groups: readonly RequirementGroup[],
): readonly OutlineSection[] {
  const { rest, footnotes } = withoutFootnotes(
    groups.filter(
      (group) =>
        isSummary(group) ||
        (!notTheMajor.test(group.section.trim()) &&
          !/\bhonors\b/i.test(group.section)),
    ),
  );
  const kept = repairedGroups(rest);
  const sections: {
    raw: string;
    entries: OutlineEntry[];
  }[] = [];
  let heading:
    | { readonly number: number; readonly name: string; used: boolean }
    | undefined;
  /** Ends the heading; one that named nothing keeps a line of its own. */
  const flush = () => {
    if (heading?.used === false) {
      const { name, number } = heading;
      const counts = quantity.test(name);
      sections.at(-1)?.entries.push({
        kind: "statement",
        number,
        name: counts ? undefined : name,
        sentence: counts ? name : undefined,
        credits: undefined,
        offers: undefined,
        asks: counts,
        footnote: false,
      });
    }
    heading = undefined;
  };
  /** The heading's name, for what stands under it. */
  const underHeading = (): string | undefined => {
    if (heading !== undefined) {
      heading.used = true;
    }
    return heading?.name;
  };
  /** Whether a statement has offered options, and whether one has begun. */
  let options: "none" | "offered" | "begun" = "none";
  for (const [index, group] of kept.entries()) {
    if (sections.at(-1)?.raw !== group.section) {
      flush();
      options = "none";
      sections.push({ raw: group.section, entries: [] });
    }
    const entries = sections.at(-1)?.entries ?? [];
    if (isSummary(group)) {
      if (entries.length === 0) {
        entries.push({
          kind: "summary",
          number: group.number,
          name: undefined,
          sentence: undefined,
          credits: undefined,
          rows: summaryRows(kept),
        });
      }
      continue;
    }
    const label = group.label;
    const isOption = optionLabel.test(label);
    const next = kept[index + 1];
    const beforeOption =
      next?.section === group.section && optionLabel.test(next.label);
    if (totalLabel.test(label) && !hasRows(group)) {
      flush();
      options = "none";
      entries.push({
        kind: "total",
        number: group.number,
        name: undefined,
        sentence: label,
        credits: group.credits,
      });
      continue;
    }
    if (isOption && options === "none" && hasLaterOption(kept, index)) {
      entries.push({
        kind: "statement",
        number: group.number,
        name: underHeading(),
        sentence: undefined,
        credits: undefined,
        offers: "alternatives",
        asks: true,
        footnote: false,
      });
      options = "offered";
    }
    if (!hasRows(group)) {
      if (options !== "none" && isOption) {
        options = "begun";
        entries.push({
          kind: "list",
          number: group.number,
          ...optionName(label),
          credits: group.credits,
          rule: { kind: "unstated" },
          lines: [],
          ranges: [],
          option: true,
          counted: false,
          alsoNeeded: false,
        });
        continue;
      }
      const name = withoutColon(label);
      if (
        group.rule.kind === "unstated" &&
        isName(name) &&
        !namedAsk.test(label) &&
        !beforeOption
      ) {
        flush();
        options = "none";
        // Its credits ("Electives, 15") are for all that stands under it.
        if (group.credits !== undefined) {
          entries.push({
            kind: "statement",
            number: group.number,
            name,
            sentence: undefined,
            credits: group.credits,
            offers: undefined,
            asks: true,
            footnote: false,
          });
        }
        heading = {
          number: group.number,
          name,
          used: group.credits !== undefined,
        };
        continue;
      }
      const scrap = isScrap(label);
      const words = scrap ? scrapText(label) : name;
      if (words === undefined || words === "") {
        continue;
      }
      const own =
        nameBefore.exec(label)?.[1] ??
        withoutColon(label.replace(rulePhrase, ""));
      const named = own !== name && isName(own) ? own : undefined;
      // One allowed kind of course isn't a heading over the next: "Courses
      // numbered 300+ in the CoE", then "Courses numbered 300+ in MATH…".
      const parallel =
        heading?.used === false &&
        !asks.test(name) &&
        (courseNumbers.test(heading.name) || isBareName(entries.at(-1)));
      // "Capstone, 3 credits", then "Additional credits…, 42 credits", or
      // "Engr Comm 2" over a list of 3 credits, then "At least 15 credits…".
      const row = entries.at(-1);
      const apart =
        group.credits !== undefined &&
        row?.credits !== undefined &&
        (row.kind === "list" || row.sentence === undefined) &&
        row.name === heading?.name;
      if (named !== undefined || parallel || apart) {
        flush();
      }
      const pickOne = group.rule.kind === "courses" && group.rule.count === 1;
      const addsToList =
        group.credits === undefined &&
        anyCourse.test(name) &&
        entries.findLast((entry) => !isAnyCourse(entry))?.kind === "list";
      entries.push({
        kind: "statement",
        number: group.number,
        name: named ?? underHeading(),
        sentence: afterName(words, named),
        credits: group.credits,
        // "One of the following options" with no option after it says itself.
        offers: beforeOption && pickOne ? "one" : undefined,
        asks:
          !addsToList &&
          !allowance.test(name) &&
          !totalName.test(label) &&
          (group.rule.kind !== "unstated" ||
            group.credits !== undefined ||
            asks.test(name) ||
            asksForNumber(name) ||
            (named !== undefined && demand.test(name)) ||
            (!scrap && name.length <= longestName && quantity.test(name))),
        footnote: false,
      });
      options = beforeOption || pickOne ? "offered" : "none";
      continue;
    }
    const needed = followsChoice(group, kept[index - 1]);
    let rule = ruleOf(needed ? { ...group, rule: { kind: "all" } } : group);
    const labelled = options !== "none" && isOption;
    if (labelled) {
      options = "begun";
    }
    let name: string | undefined;
    let sentence: string | undefined;
    if (isScrap(label)) {
      sentence = scrapText(label);
    } else {
      const whole = withoutColon(label);
      if (rule.kind === "unstated") {
        // "Quantum Physics (complete either)": a name, and what it asks for.
        const own = withoutColon(label.replace(rulePhrase, ""));
        if (own !== whole && isName(own)) {
          name = own;
          sentence = afterName(whole, own);
        } else if (isName(whole)) name = whole;
        else if (labelled) ({ name, sentence } = optionName(label));
        else if (whole !== "") sentence = whole;
      } else {
        const own = withoutColon(label.replace(rulePhrase, ""));
        name = isName(own) ? own : undefined;
        const rest = name === undefined ? label : label.replace(name, "");
        if (!isPlain(rest, rule)) {
          // Our short rule would drop part of what it says, so it speaks.
          sentence = afterName(whole, name);
          rule = { kind: "unstated" };
        }
      }
    }
    if (name !== undefined && !labelled) {
      flush();
      options = "none";
    }
    // Credits of its own make it a requirement of its own, not the option's.
    if (!labelled && group.credits !== undefined) {
      options = "none";
    }
    const option = options === "begun";
    const above = entries.at(-1);
    entries.push({
      kind: "list",
      number: group.number,
      // "Complete two of the following" after "Option 3:" is option 3's.
      name: name ?? (option ? undefined : underHeading()),
      sentence,
      credits: group.credits,
      rule,
      lines: group.lines,
      ranges: group.ranges,
      option,
      counted: false,
      alsoNeeded:
        needed &&
        heading === undefined &&
        above?.kind === "list" &&
        above.name !== undefined,
    });
  }
  flush();
  for (const section of sections) {
    // A name over no list is one line of the text, as in a list of the
    // departments whose courses count, not a heading over what comes next.
    section.entries = section.entries.map((entry, index, all) =>
      isBareName(entry) &&
      (courseNumbers.test(entry.name) ||
        index === all.length - 1 ||
        all[index + 1]?.kind === "total" ||
        isBareName(all[index - 1]) ||
        isBareName(all[index + 1]))
        ? { ...entry, name: undefined, sentence: entry.name }
        : entry,
    );
  }
  const filled = withCounted(
    sections.filter((section) => section.entries.length > 0),
  );
  const paths = pathSections(groups, kept, filled);
  const whole = withFootnotes(
    filled.map((section) => ({ ...section, path: paths.includes(section) })),
    footnotes,
  );
  return whole.map((section, index) => ({
    // "Requirements for the major" after another section needs its name, or
    // it reads as part of that one.
    name:
      sectionName(section.raw) ??
      (whole.slice(0, index).some((other) => sectionName(other.raw))
        ? sentenceCase(cleaned(section.raw)).replace(/:$/, "") || undefined
        : undefined),
    path: section.path,
    limits: limitsSection.test(cleaned(section.raw)),
    entries: section.entries,
  }));
}
