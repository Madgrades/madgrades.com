import { describe, expect, it } from "vitest";
import type { ListQuery } from "../../api/server/madgrades-api.ts";
import type { Course } from "../../domain/course/course.ts";
import { loadSearch, orderBy, searchFilter } from "./load-search.ts";
import type { SearchQuery } from "./search-query.ts";

const base: SearchQuery = {
  query: "",
  page: 1,
  subjects: [],
  instructors: [],
  sort: "relevance",
  compareWith: undefined,
};

describe("searchFilter", () => {
  it("matches any picked subject and any picked instructor", () => {
    expect(searchFilter(base)).toBe("");
    expect(searchFilter({ ...base, subjects: ["266"] })).toBe(
      'subjects:"subjects/266"',
    );
    expect(
      searchFilter({
        ...base,
        subjects: ["266", "600"],
        instructors: ["0006188083"],
      }),
    ).toBe(
      '(subjects:"subjects/266" OR subjects:"subjects/600") AND instructors:"instructors/0006188083"',
    );
  });

  it("leaves out IDs a filter can't quote and picks past the API's 10", () => {
    expect(searchFilter({ ...base, subjects: ['2"6', "a/b", "266"] })).toBe(
      'subjects:"subjects/266"',
    );
    const many = Array.from({ length: 12 }, (_, i) => String(i));
    const filter = searchFilter({
      ...base,
      subjects: many,
      instructors: ["1"],
    });
    expect(filter.split(" OR ")).toHaveLength(10);
    expect(filter).not.toContain("instructors");
  });
});

describe("orderBy", () => {
  it("sorts by number, and by best match or most graded otherwise", () => {
    expect(orderBy("number", true)).toBe("number");
    expect(orderBy("number_desc", false)).toBe("number desc");
    expect(orderBy("relevance", true)).toBe("");
    expect(orderBy("relevance", false)).toBe("graded desc");
  });
});

describe("loadSearch", () => {
  const course = { id: "c1" } as Course;
  function fakeApi(
    calls: { method: string; query?: string; list: ListQuery }[],
  ) {
    const page = (list: ListQuery) =>
      Promise.resolve({ items: [course], total: 51, list });
    return {
      subjects: () => Promise.resolve(new Map()),
      instructors: () => Promise.resolve(new Map()),
      course: () => Promise.resolve(undefined),
      listCourses: (list: ListQuery) => {
        calls.push({ method: "list", list });
        return page(list);
      },
      searchCourses: (query: string, list: ListQuery) => {
        calls.push({ method: "search", query, list });
        return page(list);
      },
    };
  }

  it("asks the search for one page of 25, filtered and sorted", async () => {
    const calls: { method: string; query?: string; list: ListQuery }[] = [];
    const results = await loadSearch(fakeApi(calls), {
      ...base,
      query: "introduction",
      page: 3,
      subjects: ["600"],
      sort: "number",
    });
    expect(calls).toEqual([
      {
        method: "search",
        query: "introduction",
        list: {
          filter: 'subjects:"subjects/600"',
          orderBy: "number",
          offset: 50,
          pageSize: 25,
        },
      },
    ]);
    expect(results.total).toBe(51);
    expect(results.pages).toBe(3);
  });

  it("lists courses by number when there are no words", async () => {
    const calls: { method: string; query?: string; list: ListQuery }[] = [];
    await loadSearch(fakeApi(calls), { ...base, sort: "number_desc" });
    expect(calls).toEqual([
      {
        method: "list",
        list: { filter: "", orderBy: "number desc", offset: 0, pageSize: 25 },
      },
    ]);
  });
});
