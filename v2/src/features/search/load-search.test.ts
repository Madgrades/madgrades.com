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
      },
    ]);
    expect(results).toBe(view);
  });
});
