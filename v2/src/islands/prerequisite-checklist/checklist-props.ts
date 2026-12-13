import type { Grades } from "../../domain/grades/grades.ts";
import type { Requirement } from "../../domain/prerequisites/requirement.ts";

/** A course card, ready to draw: the page worked out its link and bars. */
export interface CardData {
  /** What a tick on it is stored as. */
  readonly key: string;
  /** Such as `COMP SCI 300`. */
  readonly listing: string;
  readonly title: string | undefined;
  /** Its prerequisites page, or its course page without one. */
  readonly href: string | undefined;
  /** Its A to F grades, drawn as the mini grade chart. */
  readonly grades: Grades;
  /**
   * Gives each grade's share and the count of grades, or says
   * "No grades", shown in the chart's place, when the course has none.
   */
  readonly barsLabel: string;
}

/** A part of a requirement that isn't a course, as a card. */
export interface ConditionData {
  /** Such as "Standing". */
  readonly kind: string;
  /** Such as "Graduate or professional standing". */
  readonly label: string;
}

/** A course that lists the page's course as a requisite. */
export interface LaterData {
  readonly card: CardData;
  /** Set when the course may be taken in the same semester as this one. */
  readonly sameTime: boolean;
  readonly requirement: Requirement | undefined;
}

/** The courses of one subject that list the page's course as a requisite. */
export interface LaterGroupData {
  /** Such as "COMP SCI (12)". */
  readonly heading: string;
  readonly courses: readonly LaterData[];
}

/** The island's copy, translated on the server. */
export interface ChecklistLabels {
  /** The switch's two sides, with their counts: "Requisites (18)". */
  readonly requisitesTab: string;
  readonly requiredForTab: string;
  /** The panels' headings. */
  readonly requisitesHeading: string;
  readonly checkHint: string;
  /** Unticks every course: "Clear ({count})", filled in the browser. */
  readonly clear: string;
  /** Box labels: one course or condition, a choice, a set. */
  readonly required: string;
  readonly oneOfThese: string;
  readonly allOfThese: string;
  /**
   * A group inside a box as one row's words, such as "One of: MATH 211,
   * 221 or 217", by `requirementKey`.
   */
  readonly groups: Readonly<Record<string, string>>;
  /** Above numbered boxes: "You need all of these:". */
  readonly needAll: string;
  /** A course row's checkbox name, with `{name}`: "I've taken COMP SCI 300". */
  readonly checkCourse: string;
  /** A condition row's checkbox name, with `{name}`: "This applies to me: ...". */
  readonly checkCondition: string;
  readonly done: string;
  readonly taken: string;
  readonly or: string;
  readonly youConfirm: string;
  readonly sameTimeOk: string;
  /** By minimum grade, such as `C`: "Grade of C or better". */
  readonly minGrades: Readonly<Record<string, string>>;
  /** By number hidden: "Show 2 more". */
  readonly showMore: Readonly<Record<number, string>>;
  readonly met: string;
  readonly stillNeededOne: string;
  readonly stillNeededEach: string;
  /** Above each still-needed group, by its kind (`neededGroupKind`). */
  readonly neededGroup: {
    /** By subject code, such as `MATH`: "One of these MATH courses". */
    readonly subject: Readonly<Record<string, string>>;
    readonly courses: string;
    readonly mixed: string;
    readonly onlyCourse: string;
    readonly onlyOther: string;
  };
  /** Warns that a ticked course keeps the student out; has `{courses}`. */
  readonly excluded: string;
  /** The result's pointer to the warning above, before its link. */
  readonly excludedAbove: string;
  /** The link to the warning above. */
  readonly excludedAboveLink: string;
  /** The button that unchecks an excluded course; has `{course}`. */
  readonly uncheckExcluded: string;
  /** Said once it's unchecked; has `{course}`. */
  readonly uncheckedExcluded: string;
  /** What "Not open to students with credit for" means, in plain words. */
  readonly exclusionGloss: string;
  readonly laterHeading: string;
  /** "23 courses in 6 subjects list COMP SCI 540 as a requisite." */
  readonly laterCount: string;
  readonly laterMetCount: Readonly<Record<number, string>>;
  /** Before the ways not followed, such as "Or instead:". */
  readonly otherWays: string;
  /** Names a way not followed that is a set of courses. */
  readonly otherCourses: string;
  /** By number of courses in a subject: "Show all 12". */
  readonly showAllLater: Readonly<Record<number, string>>;
  /** By number of subjects hidden: "Show 4 more subjects". */
  readonly moreSubjects: Readonly<Record<number, string>>;
  /** A "Required for" row's status lines. */
  readonly laterStatus: {
    /** The language lists are joined in, such as "en". */
    readonly locale: string;
    /** "You'd meet the requisites". */
    readonly met: string;
    /** By number of requisites left: "Partly met · needs 1 more course". */
    readonly partial: Readonly<Record<number, string>>;
    /** "Also requires {needs}". */
    readonly also: string;
    /** "No other requisites". */
    readonly none: string;
    /** "one of {options}". */
    readonly oneOf: string;
    /** By count: "2 others". */
    readonly others: Readonly<Record<number, string>>;
    /** By count: "2 more". */
    readonly andMore: Readonly<Record<number, string>>;
    /** "Can be taken at the same time". */
    readonly sameTime: string;
  };
  /** In place of the chart on a card for a course with no A to F grades. */
  readonly noGrades: string;
}

/** What the page's requirement section shows. */
export type RequirementSection =
  | { readonly kind: "none"; readonly text: string }
  | { readonly kind: "understood"; readonly tree: Requirement }
  | {
      readonly kind: "unclear";
      readonly sentence: string;
      readonly quote: string;
      readonly named: readonly string[];
    };

export interface ChecklistProps {
  readonly labels: ChecklistLabels;
  /** The page's language, for numbers the island writes. */
  readonly locale: string;
  /** What a tick on the page's own course is stored as. */
  readonly courseKey: string;
  readonly requirement: RequirementSection;
  /** Cards by listing, for every listing a requirement names. */
  readonly cards: Readonly<Record<string, CardData>>;
  /** Conditions by tick key. */
  readonly conditions: Readonly<Record<string, ConditionData>>;
  readonly exclusions: readonly CardData[];
  readonly exclusionsLabel: string;
  /** By subject, largest first. */
  readonly later: readonly LaterGroupData[];
}
