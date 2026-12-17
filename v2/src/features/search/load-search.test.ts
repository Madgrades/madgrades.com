import { describe, expect, it } from "vitest";
import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import { noGrades } from "../../domain/grades/grades.ts";
import type {
  SearchRequest,
  SearchView,
} from "../../domain/listing/list-views.ts";
import { loadSearch } from "./load-search.ts";
import { searchQueryFromUrl } from "./search-query.ts";

const view: SearchView = {
  exactMatches: [],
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
  designations: [],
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
        levels: [],
        designations: [],
        listDesignations: false,
      },
    ]);
    expect(results).toBe(view);
  });

  it("asks for every designation for the filter when told to", async () => {
    const requests: SearchRequest[] = [];
    await loadSearch(
      {
        searchPage: (request) => {
          requests.push(request);
          return Promise.resolve(view);
        },
      },
      searchQueryFromUrl(new URLSearchParams("")),
      { listDesignations: true },
    );
    expect(requests[0]?.listDesignations).toBe(true);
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
    expect(browsed?.courses.map((c) => c.code)).toEqual([
      "actv",
      "hist",
      "ungr",
    ]);

    const byNumber = await loadSearch(
      { searchPage: () => Promise.resolve(mixed) },
      searchQueryFromUrl(new URLSearchParams("sort=number")),
    );
    expect(byNumber?.courses.map((c) => c.code)).toEqual([
      "ungr",
      "hist",
      "actv",
    ]);
  });

  it("forwards single and multiple course levels in one API call", async () => {
    const requests: SearchRequest[] = [];
    const api = {
      searchPage: (request: SearchRequest) => {
        requests.push(request);
        return Promise.resolve(view);
      },
    };

    await loadSearch(
      api,
      searchQueryFromUrl(new URLSearchParams("level=500&page=3")),
    );
    await loadSearch(
      api,
      searchQueryFromUrl(
        new URLSearchParams("query=comp+sci&level=100&level=700"),
      ),
    );

    expect(requests).toHaveLength(2);
    expect(requests[0]).toMatchObject({
      query: "",
      page: 3,
      levels: [500],
    });
    expect(requests[1]).toMatchObject({
      query: "comp sci",
      page: 1,
      levels: [100, 700],
    });
  });

  it("asks for the catalog designations the URL names, with the other filters", async () => {
    const requests: SearchRequest[] = [];
    await loadSearch(
      {
        searchPage: (request) => {
          requests.push(request);
          return Promise.resolve(view);
        },
      },
      searchQueryFromUrl(
        new URLSearchParams(
          "designation=core-gened/social-and-behavioral-science&level=200&sort=number",
        ),
        { designations: true },
      ),
    );
    expect(requests[0]).toMatchObject({
      designations: ["core-gened/social-and-behavioral-science"],
      levels: [200],
      sort: "number",
    });
  });

  it("is undefined when the API has no such designation", async () => {
    const api = {
      searchPage: () => Promise.resolve(undefined),
    } as unknown as Pick<VisitorApi, "searchPage">;
    const results = await loadSearch(
      api,
      searchQueryFromUrl(new URLSearchParams("designation=level/gone"), {
        designations: true,
      }),
    );
    expect(results).toBeUndefined();
  });
});
