import { searchExampleCourses, searchExamples } from "./search-examples.ts";

describe("search examples", () => {
  it("has about as many examples as the hero has always rotated", () => {
    expect(searchExamples.length).toBeGreaterThanOrEqual(80);
    expect(searchExamples.length).toBeLessThanOrEqual(110);
  });

  it("lists the queries in the same order as the courses", () => {
    expect(searchExamples).toEqual(searchExampleCourses.map((e) => e.query));
  });

  it("has no repeated queries", () => {
    const lower = searchExamples.map((q) => q.toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });

  it.each(searchExampleCourses)(
    "$query is a short, trimmed query naming a course",
    ({ query, number, title }) => {
      expect(query).toBe(query.trim());
      expect(query).not.toMatch(/\s{2}/);
      // No en or em dashes: students type plain hyphens.
      expect(query).not.toMatch(/[\u2013\u2014]/);
      expect(query.length).toBeGreaterThan(2);
      // Long ones overflow the placeholder on a phone.
      expect(query.length).toBeLessThanOrEqual(40);
      expect(number).toMatch(/^\d{1,3}$/);
      expect(title.trim()).not.toBe("");
    },
  );

  it("mixes subject-and-number queries with course titles", () => {
    const numbered = searchExamples.filter((q) => /\d{3}$/.test(q));
    expect(numbered.length).toBeGreaterThanOrEqual(20);
    expect(searchExamples.length - numbered.length).toBeGreaterThanOrEqual(20);
  });
});
