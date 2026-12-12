import { describe, expect, it } from "vitest";
import { requiredFor } from "./required-for.ts";

const course = (...codes: string[]) => ({ codes });

describe("requiredFor", () => {
  it("groups by first listing's subject, largest first", () => {
    const courses = [
      course("MATH 222"),
      course("COMP SCI 400"),
      course("MATH 234"),
      course("E C E 252", "COMP SCI 252"),
      course("COMP SCI 354"),
      course("MATH 240", "COMP SCI 240"),
    ];
    const result = requiredFor(courses);
    expect(result.total).toBe(6);
    expect(
      result.groups.map((group) => [
        group.subject,
        group.courses.map((c) => c.codes[0]),
      ]),
    ).toEqual([
      ["MATH", ["MATH 222", "MATH 234", "MATH 240"]],
      ["COMP SCI", ["COMP SCI 400", "COMP SCI 354"]],
      ["E C E", ["E C E 252"]],
    ]);
  });

  it("is empty for no courses", () => {
    expect(requiredFor([])).toEqual({ total: 0, groups: [] });
  });
});
