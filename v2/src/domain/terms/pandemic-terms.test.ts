import { describe, expect, it } from "vitest";
import { isPandemicTerm } from "./pandemic-terms.ts";

describe("isPandemicTerm", () => {
  it("marks Spring 2020 to Spring 2021", () => {
    expect([1202, 1204, 1206, 1212, 1214, 1222].map(isPandemicTerm)).toEqual([
      false,
      true,
      true,
      true,
      true,
      false,
    ]);
  });
});
