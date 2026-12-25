import type {
  CourseRange,
  CreditSpan,
  GroupRule,
  RequirementGroup,
  RequirementLine,
} from "./major.ts";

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
}

export type OutlineEntry = RequirementStatement | RequirementList;

/** A run of the Guide's groups under one section heading. */
export interface OutlineSection {
  /** Undefined when the heading only says these are the requirements. */
  readonly name: string | undefined;
  /** Whether it looks like one of several paths a student picks between. */
  readonly path: boolean;
  readonly entries: readonly OutlineEntry[];
}

/** Tables printed with a major that aren't what the major asks for. */
const notTheMajor =
  /^(?:\d+ )?(?:preparation for|planning for|preparatory|recommended|advising|cals |college requirements|graduate study|summary of|(?:admission|completion) requirements$)|\binterested in\b|\btry these\b/i;

/** A label that is the rest of an alternative, such as `or E C E/ Ethics…`. */
const alternativeWords = /^or\b|\/$/i;

/** A label that is part of a table's row, such as `3-4 Asia` or `Present)`. */
const lowerStart = /^(?!or\b)[a-z]/;
const tableScraps =
  /^\d+(?:-\d+)?\s+(?!credits?\b|courses?\b|semesters?\b|advanced\b|additional\b)\S|\s\d{1,2}-\d{1,2}$|^[^(]*\)$|^(?:credits?|[\d\s.,\u2013-]*)$/i;

/**
 * How a label words its rule after a name: `Theory (complete one):`, or at
 * the label's end `(4 courses)`, `(all required)` or, after a dash, `one course`.
 */
const rulePhrase =
  /\s*\((?:complete|select|choose|take)\b[^)]*\)|(?:^|\s*[:\u2014\u2013-]+)\s*(?:complete|select|choose|take)\b.*$|\s*(?:\((?:[a-z\d]+ )?(?:required|minimum|courses?)\)|[\u2014\u2013]\s*[a-z\d]+ courses?)\s*:?$/i;

const asks =
  /^(?:and |prior to graduation, )?(?:complete|select|choose|take|students|must|every student|you|at least|at most|up to|additional credits|any|only|one elective|all|\d+ (?:courses?|credits?))\b/i;

/** A label that says a number of courses or credits: "Two courses, one each". */
const quantity =
  /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+) (?:[\w&/-]+ ){0,3}(?:courses?|credits?|required|following|options?)\b/i;

const longestName = 60;

/** A line that adds to others, not a name: a bullet, a footnote, "And one of". */
const note = /^(?:[\u2022*]|see\b|and one\b)/i;

/** The words of a rule that says nothing beyond "how many of these". */
const plainWords = new Set(
  "and complete select choose chosen take one two three four five six seven eight nine ten all both of the following these from course courses option options class classes sequence sequences list listed below credits required".split(
    " ",
  ),
);

const optionLabel = /^option\s+[\dA-Z]\b/i;

/** "Select one of the following:" and no word more. */
const plainPick =
  /^(?:complete|select|choose|take) (?:at least )?one of the following:?$/i;

/** The Guide's text without web addresses and page references. */
function cleaned(text: string): string {
  return text
    .replace(/\s*\((?:https?:|p\. ?\d)[^)]*(?:\)|$)/gi, "")
    .replace(/\s*\((?:e\.g\.,?)?\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

const isScrap = (text: string) =>
  !asks.test(text) &&
  (lowerStart.test(text) || (tableScraps.test(text) && !quantity.test(text)));

const isAlternative = (text: string) =>
  alternativeWords.test(text) &&
  text.length <= longestName &&
  !quantity.test(text);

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
    !asks.test(text) &&
    !text.endsWith(".") &&
    !note.test(text) &&
    !isScrap(text)
  );
}

const withoutColon = (text: string) => text.replace(/\s*:\s*$/, "").trim();

/** Words of the Guide's upper-case headings that keep their capitals. */
const abbreviations =
  /\([a-z& ]{2,9}\)|\b(?:i sy e|l i s|cs&d|gen&ws|amep|bba|bla|bsn)\b|\bu\.s\./g;
const properNames =
  /\b(?:(?:east|south|southeast) asian|asian|african|american|european|english|latin|greek|hebrew|chinese|japanese|korean)\b/g;

/** An upper-case heading in sentence case, keeping `(R M I)` as printed. */
function sentenceCase(text: string): string {
  const lower = text
    .toLowerCase()
    .replace(abbreviations, (short) => short.toUpperCase())
    .replace(properNames, (words) =>
      words.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()),
    );
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function sectionName(section: string): string | undefined {
  const text = cleaned(section)
    .replace(/^requirements for the major\b\s*/i, "")
    .replace(/:$/, "");
  if (
    /^(?:(?:major|course) )?requirements\b(?: for the major)?(?: are)?$|^$/i.test(
      text,
    )
  ) {
    return undefined;
  }
  // The Guide stacks an upper-case heading over a mixed-case one.
  const inner = /^(?:[A-Z&,/-]+\s+)+([A-Z][a-z].*)$/.exec(text)?.[1];
  return inner ?? (text === text.toUpperCase() ? sentenceCase(text) : text);
}

/** Section headings that name one path of several: `Fusion Plasma Focus Area`. */
const pathWords =
  /\b(?:focus|emphasis|track|pathway|concentration)$|\bfocus area$|^focus areas\b|\boption [A-Z] \(/i;

/** `Students must complete 1 of 3 focus areas: …`, which names the paths. */
const pathChoice =
  /\b(?:one|1|either)\b.*\b(?:focus areas?|emphas[ei]s|tracks?|pathways?|depth (?:areas?|categor))/i;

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
 * How much of a list to say it needs. "All" only when the Guide's label says
 * so: a list with no label arrives as `all` from older data, which is a
 * guess. A count the list can't be a choice for ("5 of 2") is not said.
 */
function ruleOf(group: RequirementGroup, label: string): GroupRule {
  const rule = group.rule;
  if (rule.kind === "all" && label === "") {
    return { kind: "unstated" };
  }
  if (rule.kind === "courses" && rule.count >= offered(group)) {
    return { kind: "unstated" };
  }
  // Credits "from" one course: the table's rows were cut short.
  if (rule.kind === "credits" && offered(group) < 2) {
    return { kind: "unstated" };
  }
  return rule;
}

const hasRows = (group: RequirementGroup) =>
  group.lines.length > 0 || group.ranges.length > 0;

/** A sentence cut by the table's width goes on in the next group's label. */
const isCut = (text: string) =>
  text.length >= 40 &&
  (/\s\d\.$/.test(text) || !/[.:;)!?]$|options?$/i.test(text));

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

/** Puts wrapped sentences and "or" rows back together. */
function rejoined(groups: readonly RequirementGroup[]): RequirementGroup[] {
  const out: RequirementGroup[] = [];
  for (const group of groups) {
    const label = cleaned(group.label);
    const previous = out.at(-1);
    if (previous?.section === group.section) {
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
      if (
        !hasRows(previous) &&
        (previous.rule.kind !== "unstated" ||
          asks.test(previous.label) ||
          rulePhrase.test(previous.label) ||
          previous.label.length > longestName) &&
        isCut(previous.label) &&
        label !== "" &&
        !asks.test(label) &&
        !optionLabel.test(label) &&
        group.rule.kind === "unstated" &&
        group.credits === undefined
      ) {
        out[out.length - 1] = {
          ...group,
          number: previous.number,
          label: `${previous.label} ${label}`,
          rule: previous.rule,
          credits: previous.credits,
        };
        continue;
      }
    }
    out.push({ ...group, label });
  }
  return out;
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
): entry is RequirementStatement =>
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
  const kept = rejoined(
    groups.filter(
      (group) =>
        !notTheMajor.test(group.section.trim()) &&
        !/\bhonors\b/i.test(group.section) &&
        (!notTheMajor.test(group.label.trim()) || quantity.test(group.label)),
    ),
  ).flatMap(withoutLaterRows);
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
    const label = group.label;
    const isOption = optionLabel.test(label);
    const next = kept[index + 1];
    const beforeOption =
      next?.section === group.section && optionLabel.test(next.label);
    if (isOption && options === "none" && hasLaterOption(kept, index)) {
      entries.push({
        kind: "statement",
        number: group.number,
        name: underHeading(),
        sentence: undefined,
        credits: undefined,
        offers: "alternatives",
        asks: true,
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
        });
        continue;
      }
      const name = withoutColon(label);
      if (group.rule.kind === "unstated" && isName(name) && !beforeOption) {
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
      const own = withoutColon(label.replace(rulePhrase, ""));
      const named = own !== name && isName(own) ? own : undefined;
      if (named !== undefined) {
        flush();
      }
      const pickOne = group.rule.kind === "courses" && group.rule.count === 1;
      entries.push({
        kind: "statement",
        number: group.number,
        name: named ?? underHeading(),
        sentence: afterName(words, named),
        credits: group.credits,
        // "One of the following options" with no option after it says itself.
        offers: beforeOption && pickOne ? "one" : undefined,
        asks:
          group.rule.kind !== "unstated" ||
          group.credits !== undefined ||
          asks.test(name) ||
          (!scrap && name.length <= longestName && quantity.test(name)),
      });
      options = beforeOption || pickOne ? "offered" : "none";
      continue;
    }
    let rule = ruleOf(group, label);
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
    });
  }
  flush();
  for (const section of sections) {
    // A name over no list is one line of the text, as in a list of the
    // departments whose courses count, not a heading over what comes next.
    section.entries = section.entries.map((entry, index, all) =>
      isBareName(entry) &&
      (index === all.length - 1 ||
        isBareName(all[index - 1]) ||
        isBareName(all[index + 1]))
        ? { ...entry, name: undefined, sentence: entry.name }
        : entry,
    );
  }
  const filled = sections.filter((section) => section.entries.length > 0);
  const choices = kept
    .filter((group) => !hasRows(group) && pathChoice.test(group.label))
    .map((group) => group.label.toLowerCase());
  const paths = filled.filter((section) => {
    const name = sectionName(section.raw)?.toLowerCase();
    return (
      pathWords.test(cleaned(section.raw)) ||
      (name !== undefined && choices.some((choice) => choice.includes(name)))
    );
  });
  return filled.map((section, index) => ({
    // "Requirements for the major" after another section needs its name, or
    // it reads as part of that one.
    name:
      sectionName(section.raw) ??
      (filled.slice(0, index).some((other) => sectionName(other.raw))
        ? sentenceCase(cleaned(section.raw)).replace(/:$/, "") || undefined
        : undefined),
    path: paths.length > 1 && paths.includes(section),
    entries: section.entries,
  }));
}
