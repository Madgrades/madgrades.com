import { describe, expect, it, vi } from "vitest";
import type { Subject } from "../../domain/course/course.ts";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import type {
  CourseCardView,
  SearchView,
} from "../../domain/listing/list-views.ts";
import type { Term } from "../../domain/terms/term.ts";
import { loadTermPage } from "./load-term-page.ts";

const summer2020: Term = {
  code: 1206,
  season: "summer",
  year: 2020,
  label: "Summer 2020",
};
const fall2025: Term = {
  code: 1262,
  season: "fall",
  year: 2025,
  label: "Fall 2025",
};
const spring2026: Term = {
  code: 1264,
  season: "spring",
  year: 2026,
  label: "Spring 2026",
};
const summer2026: Term = {
  code: 1266,
  season: "summer",
  year: 2026,
  label: "Summer 2026",
};
const fall2026: Term = {
  code: 1272,
  season: "fall",
  year: 2026,
  label: "Fall 2026",
};

const termsMap = new Map<number, Term>([
  [summer2020.code, summer2020],
  [fall2025.code, fall2025],
  [spring2026.code, spring2026],
  [summer2026.code, summer2026],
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
    termGraded: 1412,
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
    termGraded: 640,
  },
];

const emptySearch: SearchView = {
  exactMatches: [],
  courses: sampleCourses,
  total: 42,
  pages: 2,
  subjects: [],
  instructors: [],
  compareCourse: undefined,
  correctedQuery: undefined,
  designations: [],
};

const api = {
  terms: () => Promise.resolve(termsMap),
  subjects: () => Promise.resolve(subjectsMap),
  searchPage: () => Promise.resolve(emptySearch),
  termGrades: () => Promise.resolve(sampleGrades),
};

describe("loadTermPage", () => {
  it("loads a graded term with campus-wide grades, source provenance, largest courses, popular subjects, and adjacent terms", async () => {
    const result = await loadTermPage(api, "spring-2026", 1264);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;

    expect(result.view.status).toBe("graded");
    expect(result.view.grades).toEqual(sampleGrades);
    expect(result.view.termSource?.termCode).toBe(1264);
    expect(result.view.totalCourses).toBe(42);
    expect(result.view.searchAllHref).toBe("/search?term=1264");
    expect(result.view.previous?.href).toBe("/terms/fall-2025");
    expect(result.view.next?.href).toBe("/terms/summer-2026");

    // In the search's order, most graded this term first, not by the
    // yearly average (#728), with this term's count.
    expect(result.view.courses.map((c) => [c.code, c.termGraded])).toEqual([
      ["gxsj", 1412],
      ["gmup", 640],
    ]);
    expect(result.view.courses[0]?.href).toBe("/courses/gxsj?termCode=1264");

    expect(result.view.popularSubjects.map((s) => s.code)).toEqual([
      "266",
      "600",
    ]);
    expect(result.view.popularSubjects[0]?.href).toBe(
      "/search?subjects=266&term=1264",
    );
  });

  it("marks fall/spring terms newer than newestGradedCode as upcoming and skips termGrades", async () => {
    const termGrades = vi.fn(() => Promise.resolve(sampleGrades));
    const result = await loadTermPage(
      { ...api, termGrades },
      "fall-2026",
      1264,
    );
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.view.status).toBe("upcoming");
    expect(result.view.grades).toEqual(noGrades);
    // No grades yet, so no term count.
    expect(result.view.courses.map((c) => c.termGraded)).toEqual([
      undefined,
      undefined,
    ]);
    // ...so its courses go by students graded a year, not the search's order.
    expect(result.view.courses.map((c) => c.code)).toEqual(["gmup", "gxsj"]);
    expect(result.view.termSource).toBeUndefined();
    expect(termGrades).not.toHaveBeenCalled();
    expect(result.view.next).toBeUndefined();
    expect(result.view.previous?.href).toBe("/terms/summer-2026");
  });

  it("marks past and future summer terms as directory-only and skips termGrades", async () => {
    const termGrades = vi.fn(() => Promise.resolve(sampleGrades));
    for (const slug of ["summer-2020", "summer-2026"]) {
      const result = await loadTermPage({ ...api, termGrades }, slug, 1264);
      expect(result.kind).toBe("ok");
      if (result.kind !== "ok") return;
      expect(result.view.status).toBe("directory-only");
      expect(result.view.grades).toEqual(noGrades);
      expect(result.view.termSource).toBeUndefined();
    }
    expect(termGrades).not.toHaveBeenCalled();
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
