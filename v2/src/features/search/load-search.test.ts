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

  it("uses number order for queryless catalog browsing and forwards term/offering", async () => {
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
    expect(requests[0]?.sort).toBe("number");
    expect(requests[0]?.termCode).toBe(1272);
    expect(requests[0]?.offeringPattern).toBe("fall");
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
