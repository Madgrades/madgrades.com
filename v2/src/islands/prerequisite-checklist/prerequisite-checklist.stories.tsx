import type { Meta, StoryObj } from "@storybook/preact-vite";
import type { Requirement } from "../../domain/prerequisites/requirement.ts";
import type { CardData, ChecklistLabels } from "./checklist-props.ts";
import { PrerequisiteChecklist } from "./prerequisite-checklist.tsx";

const labels: ChecklistLabels = {
  beforeIt: "Before it",
  tapHint: "Tap what you've taken",
  clear: "Clear",
  pickOne: "Pick one",
  done: "Done",
  taken: "Taken",
  and: "and",
  or: "or",
  youConfirm: "You confirm this",
  sameTimeOk: "Or at the same time",
  minGrades: {},
  pickWays: { 2: "Pick one of these 2 ways" },
  showMore: {},
  prompt: "Tap the courses you've taken",
  met: "Requirement met, based on what you checked",
  stillNeededOne: "Still needed",
  stillNeededEach: "Still needed: one from each group",
  neededGroup: {
    subject: { MATH: "One of these MATH courses" },
    courses: "One of these courses",
    mixed: "One of these",
    onlyCourse: "This course",
    onlyOther: "This requirement",
  },
  excluded: "Not open to students with credit for {courses}.",
  laterHeading: "Courses this leads to",
  laterCount: "1 course lists it",
  laterMetCount: {},
  laterNone:
    "No course in the 2026-27 Guide lists COMP SCI 540 as a requirement.",
  otherWays: "Or instead:",
  otherCourses: "another set of courses",
  gradeRange: "Grades: Fall 1996 to Spring 2026",
  showAllLater: "Show all",
  requirementMet: "Requirement met",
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
      card: card(
        "course:xcak",
        "COMP SCI 540",
        "Introduction to Artificial Intelligence",
      ),
      chip: "One option",
      requirement: course("course:nzkh", "COMP SCI 400"),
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
        "We couldn't fully understand this requirement, so we can't check it for you. Here's the exact wording from the Guide.",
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
      text: "The Guide lists nothing this course needs first.",
    },
  },
};
