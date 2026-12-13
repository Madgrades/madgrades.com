import type { Meta, StoryObj } from "@storybook/preact-vite";
import "../../ui/primitives/grade-spark/grade-spark.css";
import type { Requirement } from "../../domain/prerequisites/requirement.ts";
import type { CardData, ChecklistLabels } from "./checklist-props.ts";
import { PrerequisiteChecklist } from "./prerequisite-checklist.tsx";

const labels: ChecklistLabels = {
  requisitesTab: "Requisites (1)",
  requiredForTab: "Required for (1)",
  requisitesHeading: "Requisites",
  checkHint: "Check what you've taken to see what's left",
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
  or: "or",
  youConfirm: "Check this yourself",
  sameTimeOk: "Or take it at the same time",
  minGrades: {},
  showMore: {},
  met: "Requisites met, based on what you checked",
  stillNeededOne: "Still needed",
  stillNeededEach: "Still needed: one from each group",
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
  laterCount: "1 course in 1 subject lists COMP SCI 400 as a requisite.",
  laterMetCount: {},
  otherWays: "Or instead:",
  otherCourses: "another set of courses",
  showAllLater: {},
  moreSubjects: {},
  laterStatus: {
    locale: "en",
    met: "You'd meet the requisites",
    partial: {
      1: "Partly met · needs 1 more course",
      2: "Partly met · needs 2 more courses",
    },
    also: "Also requires {needs}",
    none: "No other requisites",
    oneOf: "one of {options}",
    others: { 1: "1 other", 2: "2 others", 3: "3 others" },
    andMore: { 1: "(and 1 more)", 2: "(and 2 more)" },
    sameTime: "Can be taken at the same time",
  },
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
  sameTimeOk: false,
  minGrade: undefined,
});

const tree: Requirement = {
  kind: "any",
  sameTime: false,
  parts: [
    course("course:mgeo", "COMP SCI 300"),
    {
      kind: "condition",
      condition: { kind: "standing", levels: ["graduate/professional"] },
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
    },
  },
  exclusions: [],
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
          sameTime: false,
          requirement: course("course:nzkh", "COMP SCI 400"),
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
      kind: "unclear",
      sentence:
        "We couldn't fully read these requisites, so we can't check them for you. The Guide's exact words are below.",
      quote: "COMP SCI 300 or consent of instructor",
      named: ["COMP SCI 300"],
    },
  },
};

export const NoRequirement: Story = {
  args: {
    ...base,
    requirement: {
      kind: "none",
      text: "The Guide lists no requisites for this course.",
    },
  },
};
