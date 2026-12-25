import type { Meta, StoryObj } from "@storybook/preact-vite";
import "../../ui/primitives/grade-spark/grade-spark.css";
import type { Requirement } from "../../domain/prerequisites/requirement.ts";
import type { CardData, ChecklistLabels } from "./checklist-props.ts";
import { PrerequisiteChecklist } from "./prerequisite-checklist.tsx";

const labels: ChecklistLabels = {
  requiredForLink: "Required for (1)",
  requisitesHeading: "Requisites",
  checkHint:
    "Check what you've taken, are taking now, or have AP or transfer credit for",
  clear: "Clear ({count})",
  required: "Required",
  oneOfThese: "One of these",
  allOfThese: "All of these",
  needAll: "You need all of these:",
  checkCourse: "I've taken {name}",
  checkCondition: "This applies to me: {name}",
  groups: {},
  done: "Done",
  taken: "Taken",
  applies: "Applies to me",
  planned: "Planned",
  checkWith: "I'll take {name} in the same semester",
  sameSemester: "Take it in the same semester",
  atSameTime: "{name} at the same time",
  metRestricted:
    "Also read the note above: some students can't take this course.",
  standingKeptOut:
    "You checked a standing this course may not be open to. See the note above.",
  or: "or",
  youConfirm: "We can't check this for you",
  sameTimeOk: "Or take it at the same time",
  minGrades: {},
  showMore: {},
  showFewer: "Show fewer",
  met: "Requisites met, based on what you checked",
  stillNeeded: { 1: "You still need 1 more." },
  stillNeededEach: { 1: "You still need 1 more." },
  neededGroup: {
    subject: { MATH: "One of these MATH courses" },
    courses: "One of these courses",
    mixed: "One of these",
    onlyCourse: "This course",
    onlyOther: "This requirement",
  },
  excluded:
    "You checked {courses} as taken, so you can't also take this course for credit.",
  excludedAbove: "You checked a course that rules this one out.",
  excludedAboveLink: "See the note above.",
  uncheckExcluded: "Uncheck {course}",
  uncheckedExcluded: "{course} is no longer checked as taken.",
  exclusionGloss:
    "If you already have credit for COMP SCI 200, you can't also take this course for credit. They usually cover similar material.",
  laterHeading: "Courses that list COMP SCI 400 as a requisite",
  laterCount:
    "We found 1 course in 1 subject that lists COMP SCI 400 as a requisite. Some requisites couldn't be read and may name it too.",
  laterMetCount: {},
  otherWays: "Or instead:",
  partWays: "Some of these have other options in the list above.",
  showAllLater: {},
  moreSubjects: {},
  later: {
    met: "You'd meet the requisites",
    partly: "Partly met",
    also: "Also requires {needs}",
    alsoInstead: "Also requires {needs}. Or instead: {ways}.",
    alsoOtherWays: "Also requires {needs}. There are other ways too.",
    none: "No other requisites",
    words: "Its requisites:",
    noWords: "See its page for its requisites",
  },
  oneOf: "one of {options}",
  others: { 1: "1 other", 2: "2 others", 3: "3 others" },
  andMore: { 1: "(and 1 more)", 2: "(and 2 more)" },
  noGrades: "No grades",
};

const card = (key: string, listing: string, title: string): CardData => ({
  key,
  listing,
  title,
  href: `/courses/${key.slice(7)}`,
  grades: {
    kind: "graded",
    counts: { A: 300, AB: 250, B: 200, BC: 100, C: 100, D: 30, F: 20 },
  },
  barsLabel:
    "COMP SCI 300 grades, 1,000 A to F grades: A 30%, AB 25%, B 20%, BC 10%, C 10%, D 3%, F 2%",
});

const course = (key: string, listing: string): Requirement => ({
  kind: "course",
  listing,
  key,
  timing: "before",
  minGrade: undefined,
});

const tree: Requirement = {
  kind: "any",
  parts: [
    course("course:mgeo", "COMP SCI 300"),
    {
      kind: "condition",
      condition: {
        kind: "standing",
        levels: ["graduate/professional"],
        reach: "as-named",
      },
      key: "standing:graduate-professional",
    },
  ],
};

const meta: Meta<typeof PrerequisiteChecklist> = {
  title: "Islands/PrerequisiteChecklist",
  component: PrerequisiteChecklist,
};

export default meta;
type Story = StoryObj<typeof PrerequisiteChecklist>;

const base = {
  labels,
  locale: "en",
  courseKey: "course:nzkh",
  cards: {
    "COMP SCI 300": card("course:mgeo", "COMP SCI 300", "Programming II"),
  },
  conditions: {
    "standing:graduate-professional": {
      kind: "Standing",
      label: "Graduate/professional standing",
      inline: "graduate/professional standing",
    },
  },
  exclusions: [],
  restrictions: [],
  keptOut: [],
  exclusionsLabel: "Not open to students with credit for",
  later: [
    {
      heading: "COMP SCI (1)",
      courses: [
        {
          card: card(
            "course:xcak",
            "COMP SCI 540",
            "Introduction to Artificial Intelligence",
          ),
          lastTaught: undefined,
          role: undefined,
          requirement: {
            kind: "understood" as const,
            tree: course("course:nzkh", "COMP SCI 400"),
            without: "never" as const,
            sameTime: undefined,
          },
        },
      ],
    },
  ],
};

export const Understood: Story = {
  args: { ...base, requirement: { kind: "understood", tree } },
};

export const Unclear: Story = {
  args: {
    ...base,
    requirement: {
      kind: "line",
      text: "We couldn't fully read these requisites, so we can't check them for you. Go by the catalog's exact words above.",
    },
  },
};

export const NoRequirement: Story = {
  args: {
    ...base,
    requirement: {
      kind: "line",
      text: "The catalog lists no requisites for this course.",
    },
  },
};
