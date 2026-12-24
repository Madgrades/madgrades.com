import type { Meta, StoryObj } from "@storybook/preact-vite";
import type { ShortlistCourse } from "../../domain/shortlist/shortlist.ts";
import {
  ShortlistCompare,
  type ShortlistCompareLabels,
} from "./shortlist-compare.tsx";

const labels: ShortlistCompareLabels = {
  emptyTitle: "No courses saved yet",
  emptyBody:
    "Save courses from search results or any course page to compare them side by side.",
  browseCourses: "Browse courses",
  loading: "Loading saved courses...",
  loadError: "Could not load your saved courses.",
  retry: "Try again",
  share: "Share",
  shareTitle: "My shortlist",
  clearAll: "Clear ({count})",
  saveAll: "Save all to my shortlist",
  savedAll: "All saved",
  viewMine: "View my shortlist",
  sharedNotice: "Viewing a shared list",
  sharedEmpty: "None of the courses in this link were found.",
  saveCourse: "Save",
  savedCourse: "Saved",
  saveCourseAria: "Save {course} to my shortlist",
  unsaveCourseAria: "Remove {course} from my shortlist",
  saveFullHint: "Shortlist holds up to 20 courses",
  remove: "Remove",
  removeAria: "Remove {course} from shortlist",
  gpaLabel: "All-time Avg GPA",
  gradesCompact: "{count} grades",
  noGrades: "No grades on record.",
  perYear: "~{count} students graded a year",
  everyTerm: "Every term",
  fallOnly: "Fall only",
  springOnly: "Spring only",
  summerOnly: "Summer",
  occasionally: "Occasionally",
  springShort: "Spr",
  summerShort: "Sum",
  missingTerms: "No data for shaded terms",
  fallShort: "Fall",
  tableGrade: "Grade",
  tableShare: "Share",
  tableCount: "Count",
  addCourseLabel: "Add a course",
  addCoursePlaceholder: "Add a course (e.g. COMP SCI 300)",
  addCourseAdded: "Added",
  addCourseNoResults: "No matching courses.",
  addCourseUnavailable: "Search is unavailable.",
  viewLabel: "Comparison layout",
  viewColumns: "Columns",
  viewCards: "Cards",
  gradesRowLabel: "Grades",
  totalGradesLabel: "Total grades",
  studentsPerYearLabel: "Students graded / yr",
  perYearCompact: "~{count}/yr",
  whenOfferedLabel: "When offered",
  lastTaughtLabel: "Last taught",
  levelLabel: "Level",
  levelBand: "{level}-level",
  levelUnder100: "Under 100-level",
  levelUnknown: "No level",
  genEdLabel: "Gen Ed and Breadth",
  genEdItem: "{label}: {value}",
  genEdNone: "No Gen Ed or breadth in the course catalog",
  noGradesReported: "No grades reported",
  offeringUnknown: "Not known",
};

const sampleCourses: readonly ShortlistCourse[] = [
  {
    code: "gxsj",
    title: "Introduction to Algorithms",
    href: "/courses/gxsj/introduction-to-algorithms",
    listings: ["COMP SCI 577"],
    grades: {
      kind: "graded",
      counts: { A: 3410, AB: 1680, B: 2830, BC: 1420, C: 1130, D: 437, F: 164 },
    },
    gpa: 3.09,
    gpaPlace: "about B",
    totalGraded: 11071,
    range: "Fall 1996 to Spring 2026",
    offering: "every-term",
    recentYears: [
      {
        year: 2026,
        spring: { status: "offered" },
        summer: { status: "not-offered" },
        fall: { status: "offered" },
      },
      {
        year: 2025,
        spring: { status: "offered" },
        summer: { status: "missing", label: "Summer 2025: no data" },
        fall: { status: "offered" },
      },
      {
        year: 2024,
        spring: { status: "offered" },
        summer: { status: "not-offered" },
        fall: { status: "offered" },
      },
    ],
    gradedPerYear: 1100,
    lastTaught: "Spring 2026",
    level: 500,
  },
  {
    code: "gmup",
    title: "Elementary Matrix and Linear Algebra",
    href: "/courses/gmup/elementary-matrix-and-linear-algebra",
    listings: ["MATH 340"],
    grades: {
      kind: "graded",
      counts: { A: 4200, AB: 2100, B: 2400, BC: 1100, C: 900, D: 350, F: 200 },
    },
    gpa: 3.21,
    gpaPlace: "between B and AB",
    totalGraded: 11250,
    range: "Fall 1996 to Spring 2026",
    offering: "every-term",
    recentYears: [
      {
        year: 2026,
        spring: { status: "offered" },
        summer: { status: "offered" },
        fall: { status: "offered" },
      },
      {
        year: 2025,
        spring: { status: "offered" },
        summer: { status: "offered" },
        fall: { status: "offered" },
      },
      {
        year: 2024,
        spring: { status: "offered" },
        summer: { status: "offered" },
        fall: { status: "offered" },
      },
    ],
    gradedPerYear: 1500,
    lastTaught: "Spring 2026",
    level: 300,
  },
];

const meta: Meta<typeof ShortlistCompare> = {
  title: "Islands/ShortlistCompare",
  component: ShortlistCompare,
};

export default meta;
type Story = StoryObj<typeof ShortlistCompare>;

export const Empty: Story = {
  args: {
    labels,
    locale: "en",
  },
};

export const SharedComparison: Story = {
  args: {
    labels,
    locale: "en",
    isSharedView: true,
    sharedCourses: sampleCourses,
  },
};
