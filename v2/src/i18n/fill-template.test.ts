import { describe, expect, it } from "vitest";
import { fillTemplate } from "./fill-template.ts";

describe("fillTemplate", () => {
  it("replaces each placeholder with its value", () => {
    expect(
      fillTemplate("{count} grades in {terms}", {
        count: "84K",
        terms: "3 terms",
      }),
    ).toBe("84K grades in 3 terms");
  });

  it("inserts values as written, $ patterns included", () => {
    expect(fillTemplate("Remove {course}", { course: "Costs $& $1" })).toBe(
      "Remove Costs $& $1",
    );
  });

  it("leaves placeholders it has no value for", () => {
    expect(fillTemplate("{count} of {max}", { count: "2" })).toBe("2 of {max}");
  });
});
