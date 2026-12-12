import { describe, expect, it } from "vitest";
import { sortedUrl } from "./sort-navigation.ts";

describe("sortedUrl", () => {
  it("sets the sort, keeps the filter and starts from the first page", () => {
    expect(
      sortedUrl(
        "https://madgrades.com/subjects?q=bio&page=3#letter-B",
        "courses",
      ),
    ).toBe("/subjects?q=bio&sort=courses");
  });

  it("leaves the default sort out", () => {
    expect(
      sortedUrl("https://madgrades.com/instructors?sort=name&subjects=266", ""),
    ).toBe("/instructors?subjects=266");
  });
});
