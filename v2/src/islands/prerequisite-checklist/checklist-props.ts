import type { Grades } from "../../domain/grades/grades.ts";
import type { LaterRequirement } from "../../domain/prerequisites/later-requirement.ts";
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
  /** The label inside a sentence, such as "graduate/professional standing". */
  readonly inline: string;
}

/** A course that lists the page's course as a requisite. */
export interface LaterData {
  readonly card: CardData;
  /** Such as "Last taught Spring 2004", for a course not taught in years. */
  readonly lastTaught: string | undefined;
  /** How it takes the page's course, such as "MATH 340 is one option". */
  readonly role: string | undefined;
  readonly requirement: LaterRequirement;
}

/** The courses of one subject that list the page's course as a requisite. */
export interface LaterGroupData {
  /** Such as "COMP SCI (12)". */
  readonly heading: string;
  readonly courses: readonly LaterData[];
}

/** The words of a "Required for" row's line. */
export interface LaterLabels {
  /** "You'd meet the requisites". */
  readonly met: string;
  /** Before `also` once some of it is checked: "Partly met". */
  readonly partly: string;
  /** "Also requires {needs}". */
  readonly also: string;
  /** "Also requires {needs}. Or instead: {ways}." */
  readonly alsoInstead: string;
  /** "Also requires {needs}. There are other ways too." */
  readonly alsoOtherWays: string;
  /** "No other requisites". */
  readonly none: string;
  /** Before the Guide's words: "Its requisites:". */
  readonly words: string;
  /** In place of the Guide's words when we don't have them. */
  readonly noWords: string;
}

/** The island's copy, translated on the server. */
export interface ChecklistLabels {
  /** Phones' link down to the other list: "Required for (18)". */
  readonly requiredForLink: string;
  /** The lists' headings. */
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
  /** Above several boxes: "You need all of these:". */
  readonly needAll: string;
  /** A course row's checkbox name, with `{name}`: "I've taken COMP SCI 300". */
  readonly checkCourse: string;
  /** A condition row's checkbox name, with `{name}`: "This applies to me: ...". */
  readonly checkCondition: string;
  readonly done: string;
  readonly taken: string;
  /** The chip on a checked condition: "Applies to me". */
  readonly applies: string;
  /** The chip on a checked course to take in the same semester. */
  readonly planned: string;
  /** That course's checkbox name, with `{name}`. */
  readonly checkWith: string;
  /** Its note: "Take it in the same semester". */
  readonly sameSemester: string;
  /** Its name in a list, with `{name}`: "JOURN 202 at the same time". */
  readonly atSameTime: string;
  /** After `met`, when the catalog keeps some students out. */
  readonly metRestricted: string;
  /** In place of `met`, when it may keep out a standing that is checked. */
  readonly standingKeptOut: string;
  readonly or: string;
  readonly youConfirm: string;
  readonly sameTimeOk: string;
  /** By minimum grade, such as `C`: "Grade of C or better". */
  readonly minGrades: Readonly<Record<string, string>>;
  /** By number hidden: "Show 2 more". */
  readonly showMore: Readonly<Record<number, string>>;
  /** Closes any "Show ... more" again. */
  readonly showFewer: string;
  readonly met: string;
  /** By number of groups open: "You still need 2 more." */
  readonly stillNeeded: Readonly<Record<number, string>>;
  /** As `stillNeeded`, when some are choices: "..., one from each group." */
  readonly stillNeededEach: Readonly<Record<number, string>>;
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
  /** Said when a way not followed replaces only some of what's needed. */
  readonly partWays: string;
  /** By number of courses in a subject: "Show all 12". */
  readonly showAllLater: Readonly<Record<number, string>>;
  /** By number of subjects hidden: "Show 4 more subjects". */
  readonly moreSubjects: Readonly<Record<number, string>>;
  readonly later: LaterLabels;
  /** "one of {options}". */
  readonly oneOf: string;
  /** By count: "2 others", ending a list of options. */
  readonly others: Readonly<Record<number, string>>;
  /** By count: "(and 2 more)", after the needs named. */
  readonly andMore: Readonly<Record<number, string>>;
  /** In place of the chart on a card for a course with no A to F grades. */
  readonly noGrades: string;
}

/** What the page's requirement section shows. */
export type RequirementSection =
  /**
   * Nothing to check: the catalog lists none, we have no words for it, or we
   * couldn't fully read them.
   */
  | { readonly kind: "line"; readonly text: string }
  | { readonly kind: "understood"; readonly tree: Requirement };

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
  /** Who the Guide keeps out, in its words; never a checkbox. */
  readonly restrictions: readonly string[];
  /** Checks on a standing the `restrictions` may keep out. */
  readonly keptOut: readonly string[];
  /** By subject, largest first. */
  readonly later: readonly LaterGroupData[];
}
