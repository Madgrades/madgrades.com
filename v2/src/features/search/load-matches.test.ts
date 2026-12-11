import { describe, expect, it } from "vitest";
import type { Subject } from "../../domain/course/course.ts";
import { loadMatches } from "./load-matches.ts";
import { searchQueryFromUrl } from "./search-query.ts";

const psychology: Subject = {
  code: "820",
  name: "Psychology",
  abbreviation: "PSYCH",
  graded: 1,
  averageGraded: 1,
  gpa: undefined,
};

function api(fail = false) {
  const asked: string[] = [];
  return {
    asked,
    api: {
      searchSubjects: (q: string) => {
        asked.push(`subjects:${q}`);
        return fail
          ? Promise.reject(new Error("down"))
          : Promise.resolve([psychology]);
      },
    },
  };
}

describe("loadMatches", () => {
  it("looks up subjects for the first page of a search in one call", async () => {
    // The instructors come with the courses, so a search page makes one
    // call for its matches, not one per kind.
    const fake = api();
    const matches = await loadMatches(
      fake.api,
      searchQueryFromUrl(new URLSearchParams("query=psych")),
    );
    expect(matches).toEqual({ subjects: [psychology], instructors: [] });
    expect(fake.asked).toEqual(["subjects:psych"]);
  });

  it("skips empty searches, later pages and comparisons", async () => {
    const fake = api();
    for (const params of [
      "",
      "query=psych&page=2",
      "query=psych&compareWith=gxsj",
    ]) {
      const matches = await loadMatches(
        fake.api,
        searchQueryFromUrl(new URLSearchParams(params)),
      );
      expect(matches).toEqual({ subjects: [], instructors: [] });
    }
    expect(fake.asked).toEqual([]);
  });

  it("shows none when the API can't say", async () => {
    const matches = await loadMatches(
      api(true).api,
      searchQueryFromUrl(new URLSearchParams("query=psych")),
    );
    expect(matches).toEqual({ subjects: [], instructors: [] });
  });
});
