import { describe, expect, it } from "vitest";
import {
  entityFromPath,
  exploreQueryFromUrl,
  minimumFilter,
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
  it("uses v1's defaults and minimums", () => {
    const query = exploreQueryFromUrl("course", new URLSearchParams(""));
    expect(query).toMatchObject({
      sort: "gpa_total",
      order: "desc",
      page: 1,
      minCountAvg: 25,
      minGpaTotal: 1500,
    });
    expect(minimumFilter(query)).toBe(
      "graded >= 1500 AND average_graded >= 25",
    );
  });

  it("drops the minimums when instructors are picked, as v1", () => {
    const query = exploreQueryFromUrl(
      "course",
      new URLSearchParams("instructors[0]=0006043085"),
    );
    expect(query.minGpaTotal).toBe(0);
    expect(minimumFilter(query)).toBe("");
  });

  it("reads sort, order, page, subjects and explicit minimums", () => {
    const query = exploreQueryFromUrl(
      "instructor",
      new URLSearchParams(
        "sort=gpa&order=asc&page=4&subjects[0]=266&min_gpa_total=10",
      ),
    );
    expect(query).toMatchObject({
      sort: "gpa",
      order: "asc",
      page: 4,
      subjects: ["266"],
      minGpaTotal: 10,
    });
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
