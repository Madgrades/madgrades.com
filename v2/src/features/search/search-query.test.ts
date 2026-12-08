import { describe, expect, it } from "vitest";
import {
  compareNumbers,
  searchQueryFromUrl,
  sortParams,
} from "./search-query.ts";
import type { Instructor } from "../../domain/course/course.ts";

/** What the API returns for the instructors it knows. */
function known(...ids: string[]): ReadonlyMap<string, Instructor> {
  return new Map(
    ids.map((id) => [
      id,
      { id, name: id, graded: 0, averageGraded: 0, gpa: undefined },
    ]),
  );
}

describe("searchQueryFromUrl", () => {
  it("reads v1's search URLs", () => {
    const query = searchQueryFromUrl(
      new URLSearchParams(
        "query=calculus&page=2&subjects[0]=600&sort=number&order=desc",
      ),
      known(),
    );
    expect(query).toEqual({
      query: "calculus",
      page: 2,
      subjects: ["600"],
      instructors: [],
      sort: "number_desc",
      compareWith: undefined,
    });
  });

  it("defaults to best match and drops instructor IDs that aren't IDs", () => {
    const query = searchQueryFromUrl(
      new URLSearchParams("instructors[0]=abc&instructors[1]=0006043085"),
      known("0006043085"),
    );
    expect(query.sort).toBe("relevance");
    expect(query.instructors).toEqual(["0006043085"]);
  });

  it("pads v1's instructor IDs and ignores ones the API doesn't know", () => {
    const query = searchQueryFromUrl(
      new URLSearchParams(
        "instructors[0]=309711&instructors[1]=0000309711&instructors[2]=42",
      ),
      known("0000309711"),
    );
    expect(query.instructors).toEqual(["0000309711"]);
  });
});

describe("sortParams and compareNumbers", () => {
  it("round-trips sorts and orders numbers numerically", () => {
    expect(sortParams("number_desc")).toEqual({
      sort: "number",
      order: "desc",
    });
    expect(["577", "98", "240"].sort(compareNumbers)).toEqual([
      "98",
      "240",
      "577",
    ]);
  });
});
