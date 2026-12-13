import { describe, expect, it, vi } from "vitest";
import type {
  CourseGrades,
  CourseSuggestion,
  SuggestResult,
} from "../domain/course/course.ts";
import { gradesFromCounts, gradedTotal } from "../domain/grades/grades.ts";
import type { Term } from "../domain/terms/term.ts";
import {
  scopeCourseSuggestion,
  scopeSuggestPreview,
} from "./suggest-timeframe.ts";

const oldGrades = gradesFromCounts({
  A: 100,
  AB: 50,
  B: 50,
  BC: 20,
  C: 10,
  D: 5,
  F: 5,
});

const recentGrades = gradesFromCounts({
  A: 40,
  AB: 10,
  B: 5,
  BC: 2,
  C: 1,
  D: 0,
  F: 0,
});

const combinedGrades = gradesFromCounts({
  A: 140,
  AB: 60,
  B: 55,
  BC: 22,
  C: 11,
  D: 5,
  F: 5,
});

const topCourse: CourseSuggestion = {
  id: "course-1",
  code: "gxsj",
  number: "577",
  subjectCodes: ["266"],
  codes: ["COMP SCI 577"],
  title: "Introduction to Algorithms",
  grades: combinedGrades,
  lastTermLabel: "Spring 2026",
};

const secondaryCourse: CourseSuggestion = {
  id: "course-2",
  code: "gmup",
  number: "300",
  subjectCodes: ["266"],
  codes: ["COMP SCI 300"],
  title: "Programming II",
  grades: oldGrades,
  lastTermLabel: "Spring 2026",
};

const anchorTerm: Term = {
  code: 1264,
  year: 2026,
  season: "spring",
  label: "Spring 2026",
};

function makeCourseGrades(offerings: CourseGrades["offerings"]): CourseGrades {
  return {
    total: combinedGrades,
    offerings,
    instructors: new Map(),
  };
}

describe("scopeCourseSuggestion", () => {
  it("scopes grades to the 5-year window when recent offerings exist", () => {
    const courseGrades = makeCourseGrades([
      { termCode: 1182, grades: oldGrades, sections: [] },
      { termCode: 1254, grades: recentGrades, sections: [] },
    ]);
    const scoped = scopeCourseSuggestion(
      topCourse,
      courseGrades,
      "5y",
      anchorTerm.code,
    );
    expect(scoped.gradesTimeframe).toBe("5y");
    expect(scoped.grades?.kind).toBe("graded");
    if (scoped.grades?.kind === "graded") {
      expect(gradedTotal(scoped.grades.counts)).toBe(58);
    }
  });

  it("falls back to all-time grades for retired courses with no recent offerings", () => {
    const retiredGrades = makeCourseGrades([
      { termCode: 1142, grades: oldGrades, sections: [] },
    ]);
    const scoped = scopeCourseSuggestion(
      topCourse,
      retiredGrades,
      "5y",
      anchorTerm.code,
    );
    expect(scoped.gradesTimeframe).toBe("all");
    expect(scoped.grades).toEqual(combinedGrades);
  });
});

describe("scopeSuggestPreview", () => {
  it("performs zero extra API calls when preset is all", async () => {
    const api = {
      terms: vi.fn(),
      listCourses: vi.fn(),
      courseGrades: vi.fn(),
    };
    const input: SuggestResult = {
      courses: [topCourse, secondaryCourse],
      subjects: [],
      instructors: [],
      designations: [],
    };
    const out = await scopeSuggestPreview(api, input, "all");
    expect(out).toBe(input);
    expect(api.terms).not.toHaveBeenCalled();
    expect(api.listCourses).not.toHaveBeenCalled();
    expect(api.courseGrades).not.toHaveBeenCalled();
  });

  it("scopes only the top course when preset is 5y and leaves secondary courses unchanged", async () => {
    const api = {
      terms: vi.fn(() => Promise.resolve(new Map([[1264, anchorTerm]]))),
      listCourses: vi.fn(() =>
        Promise.resolve({
          items: [
            {
              id: "anchor-course",
              code: "anch",
              number: "100",
              subjectCodes: ["266"],
              title: "Anchor",
              graded: 5000,
              averageGraded: 500,
              gpa: 3.5,
            },
          ],
          total: 1,
        }),
      ),
      courseGrades: vi.fn((id: string) =>
        Promise.resolve(
          id === "anchor-course"
            ? makeCourseGrades([
                { termCode: 1264, grades: recentGrades, sections: [] },
              ])
            : makeCourseGrades([
                { termCode: 1182, grades: oldGrades, sections: [] },
                { termCode: 1254, grades: recentGrades, sections: [] },
              ]),
        ),
      ),
    };
    const input: SuggestResult = {
      courses: [topCourse, secondaryCourse],
      subjects: [],
      instructors: [],
      designations: [],
    };
    const out = await scopeSuggestPreview(api, input, "5y");
    expect(out.courses[0]?.gradesTimeframe).toBe("5y");
    expect(out.courses[1]).toBe(secondaryCourse);
  });
});
