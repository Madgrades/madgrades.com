import { describe, expect, it } from "vitest";
import { noGrades } from "../../domain/grades/grades.ts";
import type {
  SearchRequest,
  SearchView,
} from "../../domain/listing/list-views.ts";
import { loadSearch } from "./load-search.ts";
import { searchQueryFromUrl } from "./search-query.ts";

const view: SearchView = {
  courses: [
    {
      id: "c1",
      code: "abcd",
      title: "Experiencing Theatre",
      codes: ["THEATRE 100"],
      cues: {
        grades: noGrades,
        lastTerm: undefined,
        recentTerms: [],
        gradedPerYear: 0,
      },
    },
  ],
  total: 1,
  pages: 1,
  subjects: [],
  instructors: [],
  compareCourse: undefined,
  correctedQuery: "theatre 100",
};

describe("loadSearch", () => {
  it("asks for the page in one call, as the URL says", async () => {
    const requests: SearchRequest[] = [];
    const results = await loadSearch(
      {
        searchPage: (request) => {
          requests.push(request);
          return Promise.resolve(view);
        },
      },
      searchQueryFromUrl(
        new URLSearchParams(
          "query=theatrre+100&subjects[0]=480&instructors[0]=6043085&sort=number&page=2&compareWith=c9",
        ),
      ),
    );
    expect(requests).toEqual([
      {
        query: "theatrre 100",
        subjects: ["480"],
        instructors: ["0006043085"],
        sort: "number",
        page: 2,
        compareWith: "c9",
        termCode: undefined,
        offeringPattern: undefined,
      },
    ]);
    expect(results).toBe(view);
  });

  it("uses default graded-volume sort for queryless browsing and forwards term/offering", async () => {
    const requests: SearchRequest[] = [];
    await loadSearch(
      {
        searchPage: (request) => {
          requests.push(request);
          return Promise.resolve(view);
        },
      },
      searchQueryFromUrl(new URLSearchParams("term=1272&offering=fall")),
    );
    expect(requests[0]?.sort).toBe("relevance");
    expect(requests[0]?.termCode).toBe(1272);
    expect(requests[0]?.offeringPattern).toBe("fall");
  });

  it("prioritizes active graded courses ahead of historical and ungraded rows on default browse", async () => {
    const sampleGrades = {
      kind: "graded" as const,
      counts: { A: 50, AB: 20, B: 10, BC: 5, C: 2, D: 1, F: 0 },
    };
    const recentTerm = {
      code: 1262,
      season: "fall" as const,
      year: 2025,
      label: "Fall 2025",
    };
    const mixed: SearchView = {
      ...view,
      courses: [
        {
          id: "u1",
          code: "ungr",
          title: "Co-op",
          codes: ["A A E 1"],
          cues: {
            grades: noGrades,
            lastTerm: undefined,
            recentTerms: [],
            gradedPerYear: 0,
          },
        },
        {
          id: "h1",
          code: "hist",
          title: "Historical Seminar",
          codes: ["HIST 200"],
          cues: {
            grades: sampleGrades,
            lastTerm: {
              code: 1152,
              season: "fall",
              year: 2014,
              label: "Fall 2014",
            },
            recentTerms: [],
            gradedPerYear: 0,
          },
        },
        {
          id: "a1",
          code: "actv",
          title: "Introduction to Psychology",
          codes: ["PSYCH 202"],
          cues: {
            grades: sampleGrades,
            lastTerm: recentTerm,
            recentTerms: [recentTerm],
            gradedPerYear: 1200,
          },
        },
      ],
      total: 3,
    };

    const browsed = await loadSearch(
      { searchPage: () => Promise.resolve(mixed) },
      searchQueryFromUrl(new URLSearchParams("")),
    );
    expect(browsed.courses.map((c) => c.code)).toEqual([
      "actv",
      "hist",
      "ungr",
    ]);

    const byNumber = await loadSearch(
      { searchPage: () => Promise.resolve(mixed) },
      searchQueryFromUrl(new URLSearchParams("sort=number")),
    );
    expect(byNumber.courses.map((c) => c.code)).toEqual([
      "ungr",
      "hist",
      "actv",
    ]);
  });

  it("filters by single and multiple course levels across pages", async () => {
    const firstCourse = view.courses[0];
    if (firstCourse === undefined) {
      throw new Error("expected sample course");
    }
    const samplePage = {
      ...view,
      courses: [
        firstCourse,
        {
          ...firstCourse,
          id: "c2",
          code: "efgh",
          title: "Programming II",
          codes: ["COMP SCI 300"],
        },
        {
          ...firstCourse,
          id: "c3",
          code: "ijkl",
          title: "Algorithms",
          codes: ["COMP SCI 577"],
        },
      ],
      total: 3,
      pages: 1,
    };
    const single = await loadSearch(
      { searchPage: () => Promise.resolve(samplePage) },
      searchQueryFromUrl(new URLSearchParams("level=500")),
    );
    expect(single.total).toBe(1);
    expect(single.courses.map((c) => c.code)).toEqual(["ijkl"]);

    const multi = await loadSearch(
      { searchPage: () => Promise.resolve(samplePage) },
      searchQueryFromUrl(new URLSearchParams("level=100&level=500")),
    );
    expect(multi.total).toBe(2);
    expect(multi.courses.map((c) => c.code)).toEqual(["abcd", "ijkl"]);
  });
});
