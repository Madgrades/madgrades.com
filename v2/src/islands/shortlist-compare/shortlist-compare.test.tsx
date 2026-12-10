// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BrowserApi } from "../../api/browser/browser-api.ts";
import { writeShortlist } from "../../api/browser/shortlist-storage.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";
import {
  shortlistLimit,
  type ShortlistCourse,
} from "../../domain/shortlist/shortlist.ts";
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
  copyLink: "Copy link",
  copied: "Copied",
  clearAll: "Clear all",
  saveAll: "Save to my shortlist",
  savedAll: "Saved",
  viewMine: "View my shortlist",
  sharedNotice: "Shared shortlist",
  sharedEmpty: "None of the courses in this link were found.",
  remove: "Remove",
  removeAria: "Remove {course} from shortlist",
  gpaLabel: "GPA",
  gradesCompact: "{count} grades",
  noGrades: "No grades on record.",
  offeringLabel: "Offered",
  sizeLabel: "Class size",
  perYear: "~{count} students a year",
  everyTerm: "Every term",
  fallOnly: "Fall only",
  springOnly: "Spring only",
  summerOnly: "Summer",
  occasionally: "Occasionally",
  springShort: "Spr",
  summerShort: "Sum",
  fallShort: "Fall",
  tableGrade: "Grade",
  tableShare: "Share",
  tableCount: "Count",
  addCourseLabel: "Add a course",
  addCoursePlaceholder: "Add a course (e.g. COMP SCI 300)",
  addCourseAdded: "Added",
  addCourseNoResults: "No matching courses.",
  addCourseUnavailable: "Search is unavailable.",
};

const sampleSuggestions: readonly CourseSuggestion[] = [
  {
    id: "course-gxsj",
    code: "gxsj",
    number: "577",
    subjectCodes: ["266"],
    codes: ["COMP SCI 577"],
    title: "Introduction to Algorithms",
  },
  {
    id: "course-gmup",
    code: "gmup",
    number: "340",
    subjectCodes: ["600"],
    codes: ["MATH 340"],
    title: "Elementary Matrix and Linear Algebra",
  },
];

function fakeSuggestClient(
  courses: readonly CourseSuggestion[] = sampleSuggestions,
): BrowserApi {
  return {
    suggest: vi.fn(() =>
      Promise.resolve({ courses, subjects: [], instructors: [] }),
    ),
    searchCourses: vi.fn(() => Promise.resolve(courses)),
    searchInstructors: vi.fn(() => Promise.resolve([])),
    searchSubjects: vi.fn(() => Promise.resolve([])),
  };
}

const sampleCourses: readonly ShortlistCourse[] = [
  {
    code: "gxsj",
    title: "Introduction to Algorithms",
    href: "/courses/gxsj/introduction-to-algorithms",
    listings: ["COMP SCI 577"],
    grades: {
      kind: "graded",
      counts: { A: 300, AB: 150, B: 250, BC: 120, C: 100, D: 40, F: 20 },
    },
    gpa: 3.09,
    gpaPlace: "about B",
    totalGraded: 980,
    range: "Fall 1996 to Spring 2026",
    offering: "every-term",
    recentYears: [{ year: 2026, spring: true, summer: false, fall: true }],
    gradedPerYear: 1200,
  },
  {
    code: "gmup",
    title: "Elementary Matrix and Linear Algebra",
    href: "/courses/gmup/elementary-matrix-and-linear-algebra",
    listings: ["MATH 340"],
    grades: {
      kind: "graded",
      counts: { A: 500, AB: 180, B: 170, BC: 70, C: 50, D: 20, F: 10 },
    },
    gpa: 3.41,
    gpaPlace: "about AB",
    totalGraded: 1000,
    range: "Fall 1996 to Spring 2026",
    offering: "every-term",
    recentYears: [{ year: 2026, spring: true, summer: true, fall: true }],
    gradedPerYear: 1600,
  },
];

describe("ShortlistCompare", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows empty state when no courses are saved", () => {
    render(<ShortlistCompare labels={labels} locale="en" />);
    expect(screen.getByText("No courses saved yet")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Browse courses" }).getAttribute("href"),
    ).toBe("/search");
  });

  it("loads saved courses, shares a single scale, and supports removal", async () => {
    writeShortlist(["gxsj", "gmup"]);
    const loadCourses = vi.fn((codes: readonly string[]) =>
      Promise.resolve(sampleCourses.filter((c) => codes.includes(c.code))),
    );
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        loadCourses={loadCourses}
      />,
    );

    expect(
      await screen.findByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", {
        name: "Elementary Matrix and Linear Algebra",
      }),
    ).toBeTruthy();
    expect(screen.getAllByText("60%").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("~1,200 students a year")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove Introduction to Algorithms from shortlist",
      }),
    );
    expect(
      await screen.findByRole("link", {
        name: "Elementary Matrix and Linear Algebra",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeNull();
  });

  it("renders a shared shortlist immediately and allows saving it locally", () => {
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        isSharedView
        sharedCourses={sampleCourses}
      />,
    );
    expect(screen.getByText("Shared shortlist")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Save to my shortlist" }),
    );
    expect(screen.getByRole("button", { name: "Saved" })).toBeTruthy();
    expect(screen.queryByRole("combobox", { name: "Add a course" })).toBeNull();
  });

  it("lets visitors add courses inline and hides the picker at the limit", async () => {
    const suggestClient = fakeSuggestClient();
    const templateCourse = sampleCourses[0];
    if (templateCourse === undefined) {
      throw new Error("Expected sampleCourses to have at least one course");
    }
    const loadCourses = vi.fn((codes: readonly string[]) =>
      Promise.resolve(
        codes.map(
          (code, i) =>
            sampleCourses.find((c) => c.code === code) ?? {
              ...templateCourse,
              code,
              title: `Course ${String(i + 1)}`,
              listings: [`SUBJ ${String(100 + i)}`],
            },
        ),
      ),
    );
    render(
      <ShortlistCompare
        labels={labels}
        locale="en"
        loadCourses={loadCourses}
        suggestClient={suggestClient}
      />,
    );

    const input = screen.getByRole("combobox", { name: "Add a course" });
    fireEvent.input(input, { target: { value: "algo" } });

    const algoOption = await screen.findByRole("option", {
      name: /Introduction to Algorithms/,
    });
    fireEvent.click(algoOption);

    expect(
      await screen.findByRole("link", { name: "Introduction to Algorithms" }),
    ).toBeTruthy();

    // Searching again marks the already-added course as Added.
    const toolbarInput = screen.getByRole("combobox", { name: "Add a course" });
    fireEvent.input(toolbarInput, { target: { value: "math" } });
    const addedOption = await screen.findByRole("option", {
      name: /Introduction to Algorithms/,
    });
    expect(addedOption).toHaveAttribute("aria-disabled", "true");
    expect(addedOption).toHaveTextContent("Added");

    // Filling the shortlist to the limit (20) hides the inline picker.
    const fullCodes = Array.from(
      { length: shortlistLimit },
      (_, i) => `c${String(i + 1)}`,
    );
    writeShortlist(fullCodes);
    expect(
      await screen.findByRole("link", {
        name: `Course ${String(shortlistLimit)}`,
      }),
    ).toBeTruthy();
    expect(screen.queryByRole("combobox", { name: "Add a course" })).toBeNull();
  });
});
