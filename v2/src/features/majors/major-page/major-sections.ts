import {
  isOtherCourse,
  pairNote,
  shownTitle,
} from "../../../domain/program/guide-title.ts";
import { listingCodes } from "../../../domain/program/listing-codes.ts";
import {
  requirementOutline,
  type OutlineEntry,
  type RequirementList,
  type RequirementStatement,
} from "../../../domain/program/requirement-outline.ts";
import type {
  CourseRange,
  CreditSpan,
  GroupRule,
  MajorView,
  RequirementOption,
} from "../../../domain/program/major.ts";
import type { SummaryRow } from "../../../domain/program/requirement-summary.ts";
import type { Grades } from "../../../domain/grades/grades.ts";
import type { Term } from "../../../domain/terms/term.ts";
import { courseCanonicalPath } from "../../../domain/url/entity-path.ts";

/** A course a requirement names, ready for a course card. */
export interface CourseEntry {
  readonly listing: string;
  /** The listing's codes, one per subject it is cross-listed in. */
  readonly codes: readonly string[];
  readonly title: string;
  /** Its course page; unset when Madgrades has no course for the listing. */
  readonly href: string | undefined;
  /** Whether Madgrades' course of this number is an earlier, other one. */
  readonly numberReused: boolean;
  readonly grades: Grades | undefined;
  /** A to F grades it has given, to rank choices by how often they're taken. */
  readonly taken: number;
  /** The newest term it ran in, when that is years ago. */
  readonly lastTerm: Term | undefined;
}

/** One way to meet a line: its courses, taken together. */
export interface OptionEntry {
  readonly courses: readonly CourseEntry[];
  /** What the Guide adds after courses taken together: `recommended`. */
  readonly note: string | undefined;
}

/** A list of courses, ready to show. */
export interface GroupSection {
  readonly kind: "list";
  readonly id: string;
  /** Its own name or the heading over it, or undefined when it has neither. */
  readonly heading: string | undefined;
  /** The Guide's own words, shown in place of a rule we'd word ourselves. */
  readonly sentence: string | undefined;
  readonly credits: CreditSpan | undefined;
  readonly rule: GroupRule;
  /** Each line's options; any one option meets the line. */
  readonly lines: readonly (readonly OptionEntry[])[];
  readonly ranges: readonly CourseRange[];
  /**
   * Rows naming no course Madgrades could read, such as a table row the
   * Guide's PDF set so its codes came out garbled: their text, as course-db
   * serves it, shown plainly after the courses.
   */
  readonly notes: readonly string[];
  /** Whether it is, or belongs to, one of the options offered before it. */
  readonly option: boolean;
  /** Whether a sentence above it says how many of its lists to take. */
  readonly counted: boolean;
  /** Whether it is needed besides the named choice above it. */
  readonly alsoNeeded: boolean;
  /** Whether the Guide prints credits on every line, not over them all. */
  readonly lineCredits: boolean;
}

/** Something asked for in the Guide's words, with no courses of its own. */
export interface StatementSection {
  readonly kind: "statement";
  readonly id: string;
  readonly heading: string | undefined;
  readonly sentence: string | undefined;
  readonly credits: CreditSpan | undefined;
  /** Whether it asks for something, rather than explaining. */
  readonly asks: boolean;
  readonly offers: RequirementStatement["offers"];
  /** Whether it is a footnote about courses or rows listed elsewhere. */
  readonly footnote: boolean;
}

/** The line that closes a table with its credits. */
export interface TotalSection {
  readonly kind: "total";
  readonly id: string;
  readonly heading: undefined;
  /** The Guide's label: `Total Credits`. */
  readonly sentence: string;
  readonly credits: CreditSpan | undefined;
}

/** The table that sums the major up. */
export interface SummarySection {
  readonly kind: "summary";
  readonly id: string;
  readonly heading: undefined;
  readonly sentence: undefined;
  readonly credits: undefined;
  readonly rows: readonly (SummaryRow & { readonly id: string })[];
}

export type PageEntry =
  GroupSection | StatementSection | TotalSection | SummarySection;

/** Whether an entry is a footnote, which stands between others as if absent. */
export const isFootnote = (entry: PageEntry): boolean =>
  entry.kind === "statement" && entry.footnote;

/** The entries under one of the Guide's section headings. */
export interface PageSection {
  /** The anchor of its heading. */
  readonly id: string;
  readonly name: string | undefined;
  readonly path: boolean;
  /** Whether it holds the grades and residence the major asks for. */
  readonly limits: boolean;
  readonly entries: readonly PageEntry[];
}

/**
 * Whether a group's alternatives are choices like any other line: in "Pick
 * one", MATH 221 or MATH 211 with 213 are just more ways to meet it, so each
 * option is its own line. Elsewhere a line with options is a "One of these"
 * box: of "18 credits from" a list, BOTANY 400 or 401 may give only one's.
 */
function flattens({ rule, lines }: RequirementList): boolean {
  return (
    (rule.kind === "courses" && rule.count === 1) ||
    // The credits come from the one row, so all it offers can count.
    (rule.kind === "credits" && lines.length === 1)
  );
}

/** A choice group's lines, most taken first; other groups keep the Guide's order. */
function byTaken(
  rule: GroupRule,
  lines: readonly (readonly OptionEntry[])[],
): readonly (readonly OptionEntry[])[] {
  if (rule.kind !== "courses" && rule.kind !== "credits") {
    return lines;
  }
  const taken = (line: readonly OptionEntry[]) =>
    Math.max(0, ...line.map(optionTaken));
  return [...lines].sort((a, b) => taken(b) - taken(a));
}

/** Choices a pick or credits group shows before "Show all N". */
export const shownChoices = 3;

/** How often an option is taken: its most-taken course's grade count. */
export function optionTaken(option: OptionEntry): number {
  return Math.max(0, ...option.courses.map((course) => course.taken));
}

/**
 * The page's requirement groups. A group of choices lists its options most
 * taken first, by A to F grades given, never by GPA.
 */
export function majorSections(view: MajorView): readonly PageSection[] {
  const entry = (listing: string, title: string): CourseEntry => {
    const card = view.courses.get(listing);
    const numberReused =
      card !== undefined && isOtherCourse(listing, title, card);
    const course = numberReused ? undefined : card?.course;
    return {
      listing,
      codes: listingCodes(listing),
      title: shownTitle(title, course?.title ?? ""),
      numberReused,
      // Without the title in the address: a major lists up to 850 courses,
      // and repeating each title was a tenth of the page.
      href: course === undefined ? undefined : courseCanonicalPath(course),
      grades: course === undefined ? undefined : card?.grades,
      taken: course?.graded ?? 0,
      lastTerm: course === undefined ? undefined : card?.lastTerm,
    };
  };
  const optionEntry = ({ listings, title }: RequirementOption): OptionEntry => {
    // Courses taken together share one title, "General Physics and General
    // Physics", so each shows its own.
    const own = (listing: string) =>
      view.courses.get(listing)?.course?.title ?? "";
    return listings.length === 1
      ? {
          courses: listings.map((listing) => entry(listing, title)),
          note: undefined,
        }
      : {
          courses: listings.map((listing) =>
            entry(listing, own(listing) || title),
          ),
          note: pairNote(title, listings.map(own)),
        };
  };
  const used = new Set<string>();
  /** The entry's anchor; a group split in two gives its second part `-2`. */
  const idFor = (number: number): string => {
    const id = `group-${String(number)}`;
    const own = used.has(id) ? `${id}-2` : id;
    used.add(own);
    return own;
  };
  const list = (group: RequirementList): GroupSection => ({
    kind: "list",
    id: idFor(group.number),
    heading: group.name,
    sentence: group.sentence,
    credits: group.credits,
    rule: group.rule,
    lines: byTaken(
      group.rule,
      (flattens(group)
        ? group.lines.flatMap((line) => line.options.map((option) => [option]))
        : group.lines.map((line) => line.options)
      )
        .map((options) =>
          options
            .filter((option) => option.listings.length > 0)
            .map(optionEntry),
        )
        .filter((options) => options.length > 0),
    ),
    ranges: group.ranges,
    notes: group.lines.flatMap((line) =>
      line.options
        .filter((option) => option.listings.length === 0 && option.title !== "")
        .map((option) => option.title),
    ),
    option: group.option,
    counted: group.counted,
    alsoNeeded: group.alsoNeeded,
    lineCredits:
      group.lines.length > 0 && group.lines.every((line) => line.ownCredits),
  });
  const entryOf = (item: OutlineEntry): PageEntry => {
    switch (item.kind) {
      case "list":
        return list(item);
      case "total":
        return {
          kind: "total",
          id: idFor(item.number),
          heading: undefined,
          sentence: item.sentence,
          credits: item.credits,
        };
      case "summary":
        return {
          ...item,
          id: idFor(item.number),
          heading: undefined,
          rows: item.rows.map((row) => ({
            ...row,
            id: `row-${String(row.number)}`,
          })),
        };
      case "statement":
        return {
          kind: "statement",
          id: idFor(item.number),
          heading: item.name,
          sentence: item.sentence,
          credits: item.credits,
          asks: item.asks,
          offers: item.offers,
          footnote: item.footnote,
        };
    }
  };
  return requirementOutline(view.groups).map((section): PageSection => ({
    id: `section-${String(section.entries[0]?.number)}`,
    name: section.name,
    path: section.path,
    limits: section.limits,
    entries: section.entries.map(entryOf),
  }));
}
