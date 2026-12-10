import { describe, expect, it } from "vitest";
import {
  entityFromPath,
  exploreQueryFromUrl,
  maxMinimum,
  nextSort,
} from "./explore-query.ts";

describe("entityFromPath", () => {
  it("accepts v1's singular paths and plurals", () => {
    expect(entityFromPath(undefined)).toBe("course");
    expect(entityFromPath("courses")).toBe("course");
    expect(entityFromPath("instructor")).toBe("instructor");
    expect(entityFromPath("subjects")).toBe("subject");
    expect(entityFromPath("teachers")).toBeUndefined();
  });
});

describe("exploreQueryFromUrl", () => {
  it("uses v1's defaults, leaving the minimums to the API", () => {
    const query = exploreQueryFromUrl("course", new URLSearchParams(""));
    expect(query).toMatchObject({
      sort: "gpa_total",
      order: "desc",
      page: 1,
      minCountAvg: undefined,
      minGpaTotal: undefined,
    });
  });

  it("pads v1's instructor IDs", () => {
    const query = exploreQueryFromUrl(
      "course",
      new URLSearchParams("instructors[0]=6043085"),
    );
    expect(query.instructors).toEqual(["0006043085"]);
  });

  it("reads sort, order, page, subjects and explicit minimums", () => {
    const query = exploreQueryFromUrl(
      "instructor",
      new URLSearchParams(
        "sort=gpa&order=asc&page=4&subjects[0]=266&min_gpa_total=10&min_count_avg=x",
      ),
    );
    expect(query).toMatchObject({
      sort: "gpa",
      order: "asc",
      page: 4,
      subjects: ["266"],
      minGpaTotal: 10,
      minCountAvg: undefined,
    });
  });

  it("takes no filters for subjects", () => {
    const query = exploreQueryFromUrl(
      "subject",
      new URLSearchParams("subjects[0]=266&instructors[0]=6043085"),
    );
    expect(query.subjects).toEqual([]);
    expect(query.instructors).toEqual([]);
  });

  it("caps extreme minimums and drops invalid subject codes", () => {
    const query = exploreQueryFromUrl(
      "course",
      new URLSearchParams(
        "min_gpa_total=999999999&min_count_avg=5000000&subjects=266&subjects=../bad",
      ),
    );
    expect(query.minGpaTotal).toBe(maxMinimum);
    expect(query.minCountAvg).toBe(maxMinimum);
    expect(query.subjects).toEqual(["266"]);
  });
});

describe("nextSort", () => {
  it("sorts a new column ascending and flips the current one", () => {
    const query = exploreQueryFromUrl("course", new URLSearchParams(""));
    expect(nextSort(query, "gpa")).toEqual({ sort: "gpa", order: "asc" });
    expect(nextSort(query, "gpa_total")).toEqual({
      sort: "gpa_total",
      order: "asc",
    });
  });
});
