import {
  subjectFilterHref,
  subjectPageRequest,
  subjectQueryFromUrl,
  toggleLevel,
} from "./subject-query.ts";

describe("subjectQueryFromUrl", () => {
  it("reads the explore table's page, sort and order", () => {
    expect(
      subjectQueryFromUrl(new URLSearchParams("page=3&sort=gpa&order=asc")),
    ).toEqual({ page: 3, sort: "gpa", order: "asc", levels: [], start: false });
  });

  it("sorts by A to F grades given, most first, by default", () => {
    const query = subjectQueryFromUrl(new URLSearchParams());
    expect(query).toEqual({
      page: 1,
      sort: "gpa_total",
      order: "desc",
      levels: [],
      start: false,
    });
    expect(subjectPageRequest(query)).toEqual({
      orderBy: "graded desc",
      offset: 0,
      pageSize: 15,
    });
  });

  it("asks for the page's rows by average class size", () => {
    expect(
      subjectPageRequest({
        page: 2,
        sort: "count_avg",
        order: "asc",
        levels: [],
        start: false,
      }),
    ).toEqual({ orderBy: "average_graded", offset: 15, pageSize: 15 });
  });

  it("parses combinable levels and term params in bulletin order", () => {
    expect(
      subjectQueryFromUrl(new URLSearchParams("levels=500,200,600&term=1272")),
    ).toEqual({
      page: 1,
      sort: "gpa_total",
      order: "desc",
      termCode: 1272,
      levels: ["200", "500", "600+"],
      start: false,
    });
  });

  it("keeps Where to start in the URL on its own, dropping other filters", () => {
    expect(subjectQueryFromUrl(new URLSearchParams("start=1")).start).toBe(
      true,
    );
    expect(subjectQueryFromUrl(new URLSearchParams("start=yes")).start).toBe(
      false,
    );
    expect(
      subjectFilterHref("/subjects/266/computer-sciences", {
        start: true,
        levels: ["200"],
        termCode: 1272,
        hash: "courses",
      }),
    ).toBe("/subjects/266/computer-sciences?start=1#courses");
  });

  it("accepts 600+, repeated levels params, and ignores invalid values", () => {
    expect(
      subjectQueryFromUrl(
        new URLSearchParams("levels=600+&levels=under-100,999,200,200"),
      ).levels,
    ).toEqual(["under-100", "200", "600+"]);
    expect(
      subjectQueryFromUrl(new URLSearchParams("levels=600%2B")).levels,
    ).toEqual(["600+"]);
  });

  it("parses baseline=5y and baseline=all and ignores invalid values", () => {
    expect(
      subjectQueryFromUrl(new URLSearchParams("baseline=5y")).baseline,
    ).toBe("5y");
    expect(
      subjectQueryFromUrl(new URLSearchParams("baseline=all")).baseline,
    ).toBe("all");
    expect(
      subjectQueryFromUrl(new URLSearchParams("baseline=subject")).baseline,
    ).toBeUndefined();
  });
});

describe("toggleLevel and subjectFilterHref", () => {
  it("toggles individual levels on and off in bulletin order", () => {
    expect(toggleLevel([], "500")).toEqual(["500"]);
    expect(toggleLevel(["500"], "200")).toEqual(["200", "500"]);
    expect(toggleLevel(["200", "500"], "200")).toEqual(["500"]);
    expect(toggleLevel(["500"], "500")).toEqual([]);
  });

  it("builds clean combinable filter URLs", () => {
    expect(subjectFilterHref("/subjects/266", {})).toBe("/subjects/266");
    expect(subjectFilterHref("/subjects/266", { termCode: 1272 })).toBe(
      "/subjects/266?term=1272",
    );
    expect(subjectFilterHref("/subjects/266", { levels: ["500", "200"] })).toBe(
      "/subjects/266?levels=200,500",
    );
    expect(
      subjectFilterHref("/subjects/266", {
        levels: ["200", "600+"],
        termCode: 1272,
      }),
    ).toBe("/subjects/266?levels=200,600&term=1272");
    expect(
      subjectFilterHref("/subjects/266", {
        levels: ["200"],
        baseline: "5y",
      }),
    ).toBe("/subjects/266?levels=200&baseline=5y");
  });
});
