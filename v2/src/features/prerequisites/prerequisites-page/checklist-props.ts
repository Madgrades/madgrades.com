import { miniGradeChart } from "../../../domain/grades/mini-grade-chart.ts";
import { listingSubject } from "../../../domain/prerequisites/checklist.ts";
import type { LaterRequirement } from "../../../domain/prerequisites/later-requirement.ts";
import type { PrerequisitesView } from "../../../domain/prerequisites/prerequisites-view.ts";
import {
  isLeaf,
  requirementKey,
  type Condition,
  type CourseCard,
  type Requirement,
} from "../../../domain/prerequisites/requirement.ts";
import { requiredFor } from "../../../domain/prerequisites/required-for.ts";
import { coursePath } from "../../../domain/url/entity-path.ts";
import {
  formatCount,
  formatList,
  formatOrList,
  formatWholePercent,
} from "../../../i18n/format.ts";
import { htmlLang, t } from "../../../i18n/i18n.ts";
import { termName } from "../../../i18n/term-name.ts";
import { clearLinkMessages } from "../../../ui/clear-link/clear-link.messages.ts";
import { courseCardMessages } from "../../../ui/course-card/course-card.messages.ts";
import { courseCuesMessages } from "../../../ui/course-cues/course-cues.messages.ts";
import type {
  CardData,
  ChecklistProps,
  ConditionData,
  RequirementSection,
} from "../../../islands/prerequisite-checklist/checklist-props.ts";
import { nextRequisitesMessages as nextMessages } from "../next-requisites/next-requisites.messages.ts";
import {
  groupLabel,
  inSentence,
  requiredForSentence,
} from "../requisite-copy/requisite-copy.ts";
import { requisiteCopyMessages as copyMessages } from "../requisite-copy/requisite-copy.messages.ts";
import { prerequisitesPageMessages as m } from "./prerequisites-page.messages.ts";

const genEdNames = {
  "QR-A": m.quantitativeA,
  "QR-B": m.quantitativeB,
  "COMM-A": m.communicationA,
  "COMM-B": m.communicationB,
} as const;

const capitalized = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** The Guide's class standings, by its own words. */
const levels = {
  "first-year": m.levelFirstYear,
  freshman: m.levelFreshman,
  sophomore: m.levelSophomore,
  junior: m.levelJunior,
  senior: m.levelSenior,
  graduate: m.levelGraduate,
  professional: m.levelProfessional,
  "graduate/professional": m.levelGraduateProfessional,
  "special student": m.levelSpecial,
} as const;

/** A standing in the page's language, or in the Guide's words if new. */
function levelName(level: string): string {
  return level in levels ? t(levels[level as keyof typeof levels]) : level;
}

/** A standing's label, by who else it takes. */
const standings = {
  "or-higher": m.standingOrHigher,
  only: m.standingOnly,
  "as-named": m.standing,
} as const;

/** How the Guide ties a student to a program, by its own words. */
const programVerbs = {
  "declared in": m.programDeclaredIn,
  declared: m.programDeclared,
  "member of": m.programMemberOf,
  "classified as": m.programClassifiedAs,
} as const;

/** Program names stay in English, as the university prints them. */
function programLabel(verb: string, names: string): string {
  return verb in programVerbs
    ? t(programVerbs[verb as keyof typeof programVerbs], { names })
    : capitalized(`${verb} ${names}`.trim());
}

function leafCount(node: Requirement): number {
  return isLeaf(node)
    ? 1
    : node.parts.reduce((sum, part) => sum + leafCount(part), 0);
}

/** A condition's card copy: its kind and a short label. */
export function conditionCopy(
  condition: Condition,
): Omit<ConditionData, "inline"> {
  switch (condition.kind) {
    case "standing":
      return {
        kind: t(m.kindStanding),
        // A break after each slash, so "graduate/professional" wraps there
        // on a phone rather than mid-word.
        label: capitalized(
          t(standings[condition.reach], {
            levels: formatOrList(condition.levels.map(levelName)),
          }),
        ).replaceAll("/", "/\u200b"),
      };
    case "program":
      return {
        kind: t(m.kindProgram),
        label: programLabel(condition.verb, formatOrList(condition.names)),
      };
    case "placement":
      return {
        kind: t(m.kindPlacement),
        label: t(m.placement, { courses: formatOrList(condition.targets) }),
      };
    case "gen-ed": {
      const name =
        condition.code in genEdNames
          ? t(genEdNames[condition.code as keyof typeof genEdNames])
          : condition.code;
      return { kind: t(m.kindGenEd), label: t(m.genEd, { requirement: name }) };
    }
    case "consent":
      return {
        kind: t(m.kindConsent),
        label:
          condition.of === "instructor"
            ? t(m.consentInstructor)
            : t(m.consent, { of: condition.of }),
      };
    case "credits":
      return {
        kind: t(m.kindCredits),
        label:
          condition.subject === ""
            ? t(m.creditsAny, { count: condition.count })
            : t(m.credits, {
                count: condition.count,
                subject: formatOrList(condition.subject.split(/, or | or |, /)),
              }),
      };
    case "audience":
      return {
        kind: t(m.kindAudience),
        label: capitalized(condition.text),
      };
  }
}

/** A course card's drawing: its link, bars and their label. */
export function cardData(
  card: Pick<CourseCard, "key" | "listing" | "course" | "grades">,
): CardData {
  const { course, grades } = card;
  const chart = miniGradeChart(grades);
  return {
    key: card.key,
    listing: card.listing,
    title: course?.title,
    href: course === undefined ? undefined : coursePath(course),
    grades,
    barsLabel:
      chart === undefined
        ? t(courseCardMessages.noGrades)
        : t(chart.few ? m.barsLabelFew : m.barsLabel, {
            code: card.listing,
            shares: formatList(
              chart.shares.map(
                (s) => `${s.grade} ${formatWholePercent(s.share)}`,
              ),
            ),
            count: chart.total,
          }),
  };
}

/** Every node of a requirement, depth first. */
function nodes(tree: Requirement): readonly Requirement[] {
  return tree.kind === "course" || tree.kind === "condition"
    ? [tree]
    : [tree, ...tree.parts.flatMap(nodes)];
}

/** How a later course takes the page's course, said under its status. */
function laterRole(
  requirement: LaterRequirement,
  code: string,
): string | undefined {
  if (requirement.kind === "words") {
    return undefined;
  }
  const { without, sameTime } = requirement;
  const option = without === "option";
  const parts = [
    ...(sameTime === "only"
      ? [t(option ? m.laterOptionSameTime : m.laterMustSameTime, { code })]
      : option
        ? [t(m.laterOption, { code })]
        : []),
    ...(without === "status" ? [t(m.laterNotForAll, { code })] : []),
    ...(sameTime === "may" ? [t(m.laterMaySameTime)] : []),
  ];
  return parts.length === 0 ? undefined : parts.join(" · ");
}

/** The line in the checklist's place when there is nothing to check. */
function nothingToCheck(view: PrerequisitesView, code: string): string {
  return view.requirement.kind === "unknown"
    ? t(nextMessages.missing, { courses: code })
    : view.requirement.kind === "unclear"
      ? t(m.unclear)
      : view.restrictions.length + view.exclusions.length > 0
        ? t(m.noneElse)
        : t(m.none);
}

/** The island's props for a course's requisites page. */
export function checklistProps(view: PrerequisitesView): ChecklistProps {
  const code = view.codes[0] ?? "";
  const laterTrees = view.later.flatMap(({ requirement }) =>
    requirement.kind === "understood" ? [requirement.tree] : [],
  );
  const trees = [
    ...(view.requirement.kind === "understood" ? [view.requirement.tree] : []),
    ...laterTrees,
  ];
  const all = trees.flatMap(nodes);
  const conditions: Record<string, ConditionData> = {};
  const minGrades: Record<string, string> = {};
  const showMore: Record<number, string> = {};
  const groupLabels: Record<string, string> = {};
  const neededSubject: Record<string, string> = {};
  for (const node of all) {
    if (node.kind === "condition") {
      const copy = conditionCopy(node.condition);
      conditions[node.key] = { ...copy, inline: inSentence(copy.label) };
    } else if (node.kind === "course") {
      const subject = listingSubject(node.listing);
      neededSubject[subject] = t(m.neededSubject, { subject });
      if (node.minGrade !== undefined) {
        minGrades[node.minGrade] = t(m.minGrade, { grade: node.minGrade });
      }
    } else {
      groupLabels[requirementKey(node)] = groupLabel(node);
    }
    if (node.kind === "any") {
      if (node.parts.length > 5) {
        showMore[node.parts.length - 4] = t(m.showMore, {
          count: node.parts.length - 4,
        });
      }
    }
  }
  const groups = requiredFor(view.later).groups;
  const showAllLater: Record<number, string> = {};
  const moreSubjects: Record<number, string> = {};
  for (const group of groups) {
    showAllLater[group.courses.length] = t(m.showAllLater, {
      count: group.courses.length,
    });
  }
  for (let count = 1; count <= groups.length; count++) {
    moreSubjects[count] = t(m.moreSubjects, { count });
  }
  const laterMetCount: Record<number, string> = {};
  for (let count = 1; count <= view.later.length; count += 1) {
    laterMetCount[count] = t(m.laterMetCount, { code, count });
  }
  const cards: Record<string, CardData> = {};
  for (const [listing, card] of view.cards) {
    cards[listing] = cardData(card);
  }
  const requirement: RequirementSection =
    view.requirement.kind === "understood"
      ? { kind: "understood", tree: view.requirement.tree }
      : { kind: "line", text: nothingToCheck(view, code) };
  const others: Record<number, string> = {};
  const andMore: Record<number, string> = {};
  const stillNeeded: Record<number, string> = {};
  const stillNeededEach: Record<number, string> = {};
  // A line counts at most as many options or groups as its requirement has
  // courses and conditions.
  const mostLeaves = Math.max(0, ...trees.map(leafCount));
  for (let count = 1; count <= mostLeaves; count += 1) {
    others[count] = t(copyMessages.others, { count });
    andMore[count] = t(m.laterAndMore, { count });
    stillNeeded[count] = t(m.stillNeededCount, { count });
    stillNeededEach[count] = t(m.stillNeededEachCount, { count });
  }
  return {
    locale: htmlLang(),
    labels: {
      requiredForLink: t(m.requiredForTab, { count: view.later.length }),
      requisitesHeading: t(m.requisitesHeading),
      checkHint: t(m.checkHint),
      clear: t(clearLinkMessages.clear, { count: "{count}" }),
      required: t(m.required),
      oneOfThese: t(m.oneOfThese),
      allOfThese: t(m.allOfThese),
      needAll: t(m.needAll),
      checkCourse: t(m.checkCourse, { name: "{name}" }),
      checkCondition: t(m.checkCondition, { name: "{name}" }),
      groups: groupLabels,
      done: t(m.done),
      taken: t(m.taken),
      applies: t(m.applies),
      planned: t(m.planned),
      checkWith: t(m.checkWith, { name: "{name}" }),
      sameSemester: t(m.sameSemester),
      atSameTime: t(copyMessages.atSameTime, { name: "{name}" }),
      metRestricted: t(m.metRestricted),
      standingKeptOut: t(m.standingKeptOut),
      or: t(m.or),
      youConfirm: t(m.youConfirm),
      sameTimeOk: t(m.sameTimeOk),
      minGrades,
      showMore,
      showFewer: t(m.showFewer),
      met: t(m.met),
      stillNeeded,
      stillNeededEach,
      neededGroup: {
        subject: neededSubject,
        courses: t(m.neededCourses),
        mixed: t(m.neededMixed),
        onlyCourse: t(m.neededOnlyCourse),
        onlyOther: t(m.neededOnlyOther),
      },
      excluded: t(m.excluded, { courses: "{courses}" }),
      excludedAbove: t(m.excludedAbove),
      excludedAboveLink: t(m.excludedAboveLink),
      uncheckExcluded: t(m.uncheckExcluded, { course: "{course}" }),
      uncheckedExcluded: t(m.uncheckedExcluded, { course: "{course}" }),
      exclusionGloss: t(m.exclusionGloss, {
        courses: formatOrList(view.exclusions.map((card) => card.listing)),
      }),
      laterHeading: t(m.laterHeading, { code }),
      laterCount: requiredForSentence(code, view.later.length, groups.length),
      laterMetCount,
      otherWays: t(m.otherWays),
      partWays: t(m.partWays),
      showAllLater,
      moreSubjects,
      later: {
        met: t(m.laterMetRow),
        partly: t(m.laterPartly),
        also: t(m.laterAlso, { needs: "{needs}" }),
        alsoInstead: t(m.laterAlsoInstead, {
          needs: "{needs}",
          ways: "{ways}",
        }),
        alsoOtherWays: t(m.laterAlsoOtherWays, { needs: "{needs}" }),
        none: t(m.laterNone),
        words: t(m.laterWords),
        noWords: t(m.laterNoWords),
      },
      oneOf: t(m.laterOneOf, { options: "{options}" }),
      others,
      andMore,
      noGrades: t(courseCardMessages.noGrades),
    },
    courseKey: view.key,
    requirement,
    cards,
    conditions,
    exclusions: view.exclusions.map(cardData),
    exclusionsLabel: t(m.exclusionsLabel),
    restrictions: view.restrictions.map(capitalized),
    keptOut: view.keptOut,
    later: groups.map((group) => ({
      heading: t(m.subjectCount, {
        subject: group.subject,
        count: formatCount(group.courses.length),
      }),
      courses: group.courses.map((later) => ({
        card: cardData({
          listing: later.codes[0] ?? "",
          course: { code: later.code, title: later.title },
          grades: later.grades,
          key: later.key,
        }),
        lastTaught:
          later.lastTerm === undefined
            ? undefined
            : t(courseCuesMessages.lastTaught, {
                term: termName(later.lastTerm),
              }),
        role: laterRole(later.requirement, code),
        requirement: later.requirement,
      })),
    })),
  };
}
