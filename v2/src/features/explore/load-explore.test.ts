import { describe, expect, it } from "vitest";
import { paged, type ExploreRow } from "./load-explore.ts";

const row = (
  key: string,
  averageGraded: number,
  graded: number,
  gpa?: number,
): ExploreRow => ({
  key,
  name: key,
  href: "",
  codes: [],
  averageGraded,
  graded,
  gpa,
});

describe("paged", () => {
  const rows = [row("a", 10, 100, 3), row("b", 30, 50), row("c", 20, 200, 2.5)];

  it("sorts by average grades either way", () => {
    expect(
      paged(rows, { sort: "count_avg", order: "desc", page: 1 }).rows.map(
        (r) => r.key,
      ),
    ).toEqual(["b", "c", "a"]);
    expect(
      paged(rows, { sort: "count_avg", order: "asc", page: 1 }).rows.map(
        (r) => r.key,
      ),
    ).toEqual(["a", "c", "b"]);
  });

  it("puts entries without a GPA last", () => {
    expect(
      paged(rows, { sort: "gpa", order: "asc", page: 1 }).rows.map(
        (r) => r.key,
      ),
    ).toEqual(["c", "a", "b"]);
  });

  it("pages by fifteen", () => {
    const many = Array.from({ length: 31 }, (_, i) => row(String(i), i, i));
    const third = paged(many, { sort: "gpa_total", order: "asc", page: 3 });
    expect(third.pages).toBe(3);
    expect(third.rows.map((r) => r.key)).toEqual(["30"]);
  });
});
