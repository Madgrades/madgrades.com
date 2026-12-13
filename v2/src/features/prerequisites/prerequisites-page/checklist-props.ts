import { miniGradeChart } from "../../../domain/grades/mini-grade-chart.ts";
import { listingSubject } from "../../../domain/prerequisites/checklist.ts";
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
import { clearLinkMessages } from "../../../ui/clear-link/clear-link.messages.ts";
import { courseCardMessages } from "../../../ui/course-card/course-card.messages.ts";
import type {
  CardData,
  ChecklistProps,
  ConditionData,
  RequirementSection,
} from "../../../islands/prerequisite-checklist/checklist-props.ts";
import {
  groupLabel,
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

/** A condition's card copy: its kind and a short label. */
function leafCount(node: Requirement): number {
  return isLeaf(node)
    ? 1
    : node.parts.reduce((sum, part) => sum + leafCount(part), 0);
}

export function conditionCopy(condition: Condition): ConditionData {
  switch (condition.kind) {
    case "standing":
      return {
        kind: t(m.kindStanding),
        // A break after each slash, so "graduate/professional" wraps there
        // on a phone rather than mid-word.
        label: t(m.standing, {
          levels: capitalized(condition.levels.join(" or ")).replaceAll(
            "/",
            "/\u200b",
          ),
        }),
      };
    case "program":
      return {
        kind: t(m.kindProgram),
        label: capitalized(
          `${condition.verb} ${condition.names.join(" or ")}`.trim(),
        ),
      };
    case "placement":
      return {
        kind: t(m.kindPlacement),
        label: t(m.placement, { courses: condition.targets.join(", ") }),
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
        label: t(m.consent, { of: condition.of }),
      };
    case "credits":
      return {
        kind: t(m.kindCredits),
        label:
          condition.subject === ""
            ? t(m.creditsAny, { count: condition.count })
            : t(m.credits, {
                count: condition.count,
                subject: condition.subject,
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
export function cardData(card: CourseCard): CardData {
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

/** The island's props for a course's requisites page. */
export function checklistProps(view: PrerequisitesView): ChecklistProps {
  const code = view.codes[0] ?? "";
  const trees = [
    ...(view.requirement.kind === "understood" ? [view.requirement.tree] : []),
    ...view.later.flatMap((later) =>
      later.requirement === undefined ? [] : [later.requirement],
    ),
  ];
  const all = trees.flatMap(nodes);
  const conditions: Record<string, ConditionData> = {};
  const minGrades: Record<string, string> = {};
  const showMore: Record<number, string> = {};
  const groupLabels: Record<string, string> = {};
  const neededSubject: Record<string, string> = {};
  for (const node of all) {
    if (node.kind === "condition") {
      conditions[node.key] = conditionCopy(node.condition);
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
      : view.requirement.kind === "unclear"
        ? {
            kind: "unclear",
            sentence: t(m.unclear),
            quote: view.text,
            named: view.requirement.named,
          }
        : { kind: "none", text: t(m.none) };
  const partial: Record<number, string> = {};
  const others: Record<number, string> = {};
  const andMore: Record<number, string> = {};
  // A row counts at most as many unnamed options or groups as its
  // requirement has courses and conditions.
  const mostLeaves = Math.max(
    0,
    ...view.later.map((later) =>
      later.requirement === undefined ? 0 : leafCount(later.requirement),
    ),
  );
  for (let count = 1; count <= mostLeaves; count += 1) {
    others[count] = t(copyMessages.others, { count });
    andMore[count] = t(m.laterAndMore, { count });
    partial[count] = t(m.laterPartial, { count });
  }
  return {
    locale: htmlLang(),
    labels: {
      // No count: a choice of 12 courses needs one of them, not 12.
      requisitesTab: t(m.requisitesHeading),
      requiredForTab: t(m.requiredForTab, { count: view.later.length }),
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
      or: t(m.or),
      youConfirm: t(m.youConfirm),
      sameTimeOk: t(m.sameTimeOk),
      minGrades,
      showMore,
      met: t(m.met),
      stillNeededOne: t(m.stillNeededOne),
      stillNeededEach: t(m.stillNeededEach),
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
      laterCount: requiredForSentence(
        code,
        view.later.length,
        groups.length,
        view.citation?.academicYear ?? "",
      ),
      laterMetCount,
      otherWays: t(m.otherWays),
      otherCourses: t(m.otherCourses),
      showAllLater,
      moreSubjects,
      laterStatus: {
        locale: htmlLang(),
        met: t(m.laterMetRow),
        partial,
        also: t(m.laterAlso, { needs: "{needs}" }),
        none: t(m.laterNone),
        oneOf: t(m.laterOneOf, { options: "{options}" }),
        others,
        andMore,
        sameTime: t(m.laterSameTime),
      },
      noGrades: t(courseCardMessages.noGrades),
    },
    courseKey: view.key,
    requirement,
    cards,
    conditions,
    exclusions: view.exclusions.map(cardData),
    exclusionsLabel: t(m.exclusionsLabel),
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
          hasPage: true,
          key: later.key,
        }),
        sameTime: later.kind === "same-time",
        requirement: later.requirement,
      })),
    })),
  };
}
