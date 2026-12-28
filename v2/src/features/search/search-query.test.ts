import { describe, expect, it } from "vitest";
import {
  queryWithinLimits,
  searchQueryFromUrl,
  sortParams,
} from "./search-query.ts";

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
      levels: [],
      termCode: undefined,
      offering: undefined,
      designations: [],
    });
  });

  it("reads catalog designations' slugs only with the flag on", () => {
    const params = new URLSearchParams(
      "designation=core-gened%2Fsocial-and-behavioral-science&designation=level/elementary",
    );
    expect(searchQueryFromUrl(params).designations).toEqual([]);
    expect(
      searchQueryFromUrl(params, { designations: true }).designations,
    ).toEqual(["core-gened/social-and-behavioral-science", "level/elementary"]);
  });

  it("keeps a malformed designation for the API to turn down, once", () => {
    const params = new URLSearchParams(
      [
        "designation=level/elementary",
        "designation=level/elementary",
        "designation=../etc",
        "designation=",
      ].join("&"),
    );
    expect(
      searchQueryFromUrl(params, { designations: true }).designations,
    ).toEqual(["level/elementary", "../etc"]);
  });

  it("keeps the words to the API's limits: 10 different words, 200 bytes", () => {
    const eleven = "a b c d e f g h i j k";
    expect(queryWithinLimits(eleven)).toBe("a b c d e f g h i j");
    // Repeats and case don't count twice; "cs252" is two words.
    expect(queryWithinLimits("a A a b c d e f g h i j")).toBe(
      "a A a b c d e f g h i j",
    );
    expect(queryWithinLimits("a b c d e f g h i cs252")).toBe(
      "a b c d e f g h i cs",
    );
    // Bytes, not characters: 100 two-byte letters fill the 200.
    expect(queryWithinLimits("é".repeat(150))).toBe("é".repeat(100));
    expect(
      searchQueryFromUrl(new URLSearchParams(`query=${eleven}`)).query,
    ).toBe("a b c d e f g h i j");
  });

  it("takes at most 40 designations, more than the catalog has", () => {
    const params = new URLSearchParams(
      Array.from(
        { length: 45 },
        (_, i) => `designation=level/l${String(i)}`,
      ).join("&"),
    );
    expect(
      searchQueryFromUrl(params, { designations: true }).designations,
    ).toHaveLength(40);
  });

  it("parses single and multiple level, term and offering facets and ignores invalid values", () => {
    const single = searchQueryFromUrl(
      new URLSearchParams("level=300&term=1272&offering=fall"),
    );
    expect(single.levels).toEqual([300]);
    expect(single.termCode).toBe(1272);
    expect(single.offering).toBe("fall");

    const multi = searchQueryFromUrl(
      new URLSearchParams("level=300&level=200&level=300&level=999"),
    );
    expect(multi.levels).toEqual([200, 300]);

    const formFallback = searchQueryFromUrl(
      new URLSearchParams("sort=number_desc&offering=term:1272"),
    );
    expect(formFallback.sort).toBe("number_desc");
    expect(formFallback.termCode).toBe(1272);
    expect(formFallback.offering).toBeUndefined();

    const invalid = searchQueryFromUrl(
      new URLSearchParams("level=999&term=abc&offering=winter"),
    );
    expect(invalid.levels).toEqual([]);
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

  it("drops malformed subjects and compareWith values", () => {
    const query = searchQueryFromUrl(
      new URLSearchParams(
        "subjects=266&subjects=../bad&compareWith=../evil&page=999999",
      ),
    );
    expect(query.subjects).toEqual(["266"]);
    expect(query.compareWith).toBeUndefined();
    expect(query.page).toBe(1_000);

    const validCompare = searchQueryFromUrl(
      new URLSearchParams("compareWith=GXSJ"),
    );
    expect(validCompare.compareWith).toBe("gxsj");
  });
});

describe("designation parameters", () => {
  it("reads a slug in any case and with a slash at the end", () => {
    expect(
      searchQueryFromUrl(
        new URLSearchParams("designation=Breadth/Humanities/&designation="),
        { designations: true },
      ).designations,
    ).toEqual(["breadth/humanities"]);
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
