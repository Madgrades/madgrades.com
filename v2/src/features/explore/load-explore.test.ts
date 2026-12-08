import { describe, expect, it } from "vitest";
import type {
  ExploreRequest,
  ExploreView,
} from "../../domain/listing/list-views.ts";
import { exploreQueryFromUrl } from "./explore-query.ts";
import { loadExplore } from "./load-explore.ts";

const view: ExploreView = {
  rows: [
    {
      id: "c1",
      code: "gxsj",
      name: "Algorithms",
      codes: ["COMP SCI 577"],
      graded: 900,
      averageGraded: 45,
      gpa: 3.1,
    },
  ],
  pages: 3,
  subjects: [{ id: "266", label: "Computer Sciences" }],
  instructors: [],
  firstTerm: undefined,
};

/** The explore page one call loads, and the request it made. */
async function load(entity: "course" | "instructor" | "subject", url: string) {
  const requests: ExploreRequest[] = [];
  const data = await loadExplore(
    {
      explorePage: (request) => {
        requests.push(request);
        return Promise.resolve(view);
      },
    },
    exploreQueryFromUrl(entity, new URLSearchParams(url)),
  );
  return { data, requests };
}

describe("loadExplore", () => {
  it("asks for the page in one call, as the URL says", async () => {
    const { requests } = await load(
      "course",
      "sort=count_avg&order=asc&page=2&subjects[0]=266&instructors[0]=6043085&min_gpa_total=0",
    );
    expect(requests).toEqual([
      {
        entity: "course",
        sort: "averageGraded",
        ascending: true,
        subjects: ["266"],
        instructors: ["0006043085"],
        minGraded: 0,
        minAverageGraded: undefined,
        page: 2,
      },
    ]);
  });

  it("links a course to its page and the others to a search, as v1", async () => {
    expect((await load("course", "")).data.rows[0]?.href).toBe(
      "/courses/gxsj/algorithms",
    );
    expect((await load("instructor", "")).data.rows[0]?.href).toBe(
      "/search?instructors=c1",
    );
    expect((await load("subject", "")).data.rows[0]?.href).toBe(
      "/search?subjects=c1",
    );
  });

  it("passes the pages and chips through", async () => {
    const { data } = await load("course", "");
    expect(data.pages).toBe(3);
    expect(data.subjects).toEqual([{ id: "266", label: "Computer Sciences" }]);
    expect(data.rows[0]?.codes).toEqual(["COMP SCI 577"]);
  });
});
