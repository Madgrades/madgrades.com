import { describe, expect, it } from "vitest";
import type { Subject } from "../../domain/course/course.ts";
import { gradesFromCounts } from "../../domain/grades/grades.ts";
import type { CourseCardView, SearchView } from "../../domain/listing/list-views.ts";
import type { Term } from "../../domain/terms/term.ts";
import { loadTermPage } from "./load-term-page.ts";

const fall2025: Term = { code: 1262, season: "fall", year: 2025, label: "Fall 2025" };
const spring2026: Term = { code: 1264, season: "spring", year: 2026, label: "Spring 2026" };
const fall2026: Term = { code: 1272, season: "fall", year: 2026, label: "Fall 2026" };

const termsMap = new Map<number, Term>([
  [fall2025.code, fall2025],
  [spring2026.code, spring2026],
  [fall2026.code, fall2026],
]);

const subjectsMap = new Map<string, Subject>([
  [
    "266",
    {
      code: "266",
      abbreviation: "COMP SCI",
      name: "Computer Sciences",
      graded: 240_000,
      averageGraded: 120,
      gpa: 3.3,
    },
  ],
  [
    "600",
    {
      code: "600",
      abbreviation: "MATH",
      name: "Mathematics",
      graded: 400_000,
      averageGraded: 150,
      gpa: 3.1,
    },
  ],
]);

const sampleGrades = gradesFromCounts({
  A: 40,
  AB: 25,
  B: 20,
  BC: 8,
  C: 5,
  D: 1,
  F: 1,
});

const sampleCourses: CourseCardView[] = [
  {
    id: "c1",
    code: "gxsj",
    title: "Introduction to Algorithms",
    codes: ["COMP SCI 577"],
    cues: {
      grades: sampleGrades,
      lastTerm: fall2026,
      recentTerms: [fall2025, spring2026],
      gradedPerYear: 900,
    },
  },
  {
    id: "c2",
    code: "gmup",
    title: "Elementary Matrix and Linear Algebra",
    codes: ["MATH 340", "COMP SCI 340"],
    cues: {
      grades: sampleGrades,
      lastTerm: fall2026,
      recentTerms: [fall2025, spring2026],
      gradedPerYear: 1800,
    },
  },
];

const emptySearch: SearchView = {
  courses: sampleCourses,
  total: 42,
  pages: 2,
  subjects: [],
  instructors: [],
  compareCourse: undefined,
  correctedQuery: undefined,
};

const api = {
  terms: () => Promise.resolve(termsMap),
  subjects: () => Promise.resolve(subjectsMap),
  searchPage: () => Promise.resolve(emptySearch),
};

describe("loadTermPage", () => {
  it("loads a graded term with largest courses first, popular subjects, and adjacent terms", async () => {
    const result = await loadTermPage(api, "spring-2026", 1264);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;

    expect(result.view.status).toBe("graded");
    expect(result.view.totalCourses).toBe(42);
    expect(result.view.searchAllHref).toBe("/search?term=1264");
    expect(result.view.previous?.href).toBe("/terms/fall-2025");
    expect(result.view.next?.href).toBe("/terms/fall-2026");

    expect(result.view.courses.map((c) => c.code)).toEqual(["gmup", "gxsj"]);
    expect(result.view.courses[0]?.href).toBe("/courses/gmup?termCode=1264");

    expect(result.view.popularSubjects.map((s) => s.code)).toEqual([
      "266",
      "600",
    ]);
    expect(result.view.popularSubjects[0]?.href).toBe(
      "/search?subjects=266&term=1264",
    );
  });

  it("marks terms newer than newestGradedCode as upcoming", async () => {
    const result = await loadTermPage(api, "fall-2026", 1264);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.view.status).toBe("upcoming");
    expect(result.view.next).toBeUndefined();
    expect(result.view.previous?.href).toBe("/terms/spring-2026");
  });

  it("redirects numeric codes and uppercase slugs to canonical paths", async () => {
    expect(await loadTermPage(api, "1264", 1264)).toEqual({
      kind: "redirect",
      location: "/terms/spring-2026",
    });
    expect(await loadTermPage(api, "Spring-2026", 1264)).toEqual({
      kind: "redirect",
      location: "/terms/spring-2026",
    });
  });

  it("returns not-found for unknown slugs", async () => {
    expect(await loadTermPage(api, "winter-2026", 1264)).toEqual({
      kind: "not-found",
    });
  });
});
