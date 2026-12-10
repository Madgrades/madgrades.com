import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../domain/grades/grades.ts";
import type {
  ExploreRequest,
  ExploreView,
} from "../../domain/listing/list-views.ts";
import { exploreQueryFromUrl } from "./explore-query.ts";
import { loadExplore } from "./load-explore.ts";

const sampleGrades = gradesFromCounts({
  A: 10,
  AB: 5,
  B: 3,
  BC: 1,
  C: 1,
  D: 0,
  F: 0,
});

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
      grades: sampleGrades,
      cues: undefined,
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

  it("links each row to its own page", async () => {
    expect((await load("course", "")).data.rows[0]?.href).toBe(
      "/courses/gxsj/algorithms",
    );
    expect((await load("instructor", "")).data.rows[0]?.href).toBe(
      "/instructors/gxsj/algorithms",
    );
    expect((await load("subject", "")).data.rows[0]?.href).toBe(
      "/subjects/c1/algorithms",
    );
  });

  it("passes the pages, chips and row grades through", async () => {
    const { data } = await load("instructor", "");
    expect(data.pages).toBe(3);
    expect(data.subjects).toEqual([{ id: "266", label: "Computer Sciences" }]);
    expect(data.rows[0]?.codes).toEqual(["COMP SCI 577"]);
    expect(data.rows[0]?.grades).toEqual(sampleGrades);
  });
});
