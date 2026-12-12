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
   * Names the chart's most common grade and its count of grades, or says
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

/** A course the page's course leads to. */
export interface LaterData {
  readonly card: CardData;
  /** "Required", "One option" or "At the same time". */
  readonly chip: string;
  readonly requirement: Requirement | undefined;
}

/** The island's copy, translated on the server. */
export interface ChecklistLabels {
  readonly beforeIt: string;
  readonly tapHint: string;
  readonly clear: string;
  readonly pickOne: string;
  readonly done: string;
  readonly taken: string;
  readonly and: string;
  readonly or: string;
  readonly youConfirm: string;
  readonly sameTimeOk: string;
  /** By minimum grade, such as `C`: "Grade of C or better". */
  readonly minGrades: Readonly<Record<string, string>>;
  /** By number of ways: "Pick one of these 3 ways". */
  readonly pickWays: Readonly<Record<number, string>>;
  /** By number hidden: "Show 2 more". */
  readonly showMore: Readonly<Record<number, string>>;
  readonly prompt: string;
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
  readonly excluded: string;
  readonly laterHeading: string;
  readonly laterCount: string;
  readonly laterMetCount: Readonly<Record<number, string>>;
  readonly laterNone: string;
  /** Before the ways not followed, such as "Or instead:". */
  readonly otherWays: string;
  /** Names a way not followed that is a set of courses. */
  readonly otherCourses: string;
  /** The terms the grade bars cover, named once above each list of cards. */
  readonly gradeRange: string | undefined;
  readonly showAllLater: string;
  readonly requirementMet: string;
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
  /** What a tick on the page's own course is stored as. */
  readonly courseKey: string;
  readonly requirement: RequirementSection;
  /** Cards by listing, for every listing a requirement names. */
  readonly cards: Readonly<Record<string, CardData>>;
  /** Conditions by tick key. */
  readonly conditions: Readonly<Record<string, ConditionData>>;
  readonly exclusions: readonly CardData[];
  readonly exclusionsLabel: string;
  readonly later: readonly LaterData[];
}
