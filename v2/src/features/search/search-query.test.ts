import { describe, expect, it } from "vitest";
import { searchQueryFromUrl, sortParams } from "./search-query.ts";

describe("searchQueryFromUrl", () => {
  it("reads v1's search URLs", () => {
    const query = searchQueryFromUrl(
      new URLSearchParams(
        "query=calculus&page=2&subjects[0]=600&sort=number&order=desc",
      ),
    );
    expect(query).toEqual({
      query: "calculus",
      page: 2,
      subjects: ["600"],
      instructors: [],
      sort: "number_desc",
      compareWith: undefined,
      level: undefined,
      termCode: undefined,
      offering: undefined,
    });
  });

  it("parses level, term and offering facets and ignores invalid values", () => {
    const query = searchQueryFromUrl(
      new URLSearchParams("level=300&term=1272&offering=fall"),
    );
    expect(query.level).toBe(300);
    expect(query.termCode).toBe(1272);
    expect(query.offering).toBe("fall");

    const invalid = searchQueryFromUrl(
      new URLSearchParams("level=999&term=abc&offering=winter"),
    );
    expect(invalid.level).toBeUndefined();
    expect(invalid.termCode).toBeUndefined();
    expect(invalid.offering).toBeUndefined();
  });

  it("defaults to best match and drops instructor IDs that aren't IDs", () => {
    const query = searchQueryFromUrl(
      new URLSearchParams("instructors[0]=abc&instructors[1]=0006043085"),
    );
    expect(query.sort).toBe("relevance");
    expect(query.instructors).toEqual(["0006043085"]);
  });

  it("pads v1's instructor IDs, once each", () => {
    const query = searchQueryFromUrl(
      new URLSearchParams(
        "instructors[0]=309711&instructors[1]=0000309711&instructors[2]=42",
      ),
    );
    expect(query.instructors).toEqual(["0000309711", "0000000042"]);
  });
});

describe("sortParams", () => {
  it("writes v1's sort and order", () => {
    expect(sortParams("number_desc")).toEqual({
      sort: "number",
      order: "desc",
    });
    expect(sortParams("relevance")).toEqual({});
  });
});
