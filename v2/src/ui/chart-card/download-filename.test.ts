import { describe, expect, it } from "vitest";
import { buildDownloadStem, slugifySegment } from "./download-filename.ts";

describe("slugifySegment", () => {
  it("lowercases and replaces non-alphanumeric runs with single hyphens", () => {
    expect(slugifySegment("COMP SCI 252")).toBe("comp-sci-252");
    expect(slugifySegment("  MATH 222  ")).toBe("math-222");
    expect(slugifySegment("GPA by term")).toBe("gpa-by-term");
  });

  it("strips diacritics from accented names", () => {
    expect(slugifySegment("José García")).toBe("jose-garcia");
  });

  it("returns empty string for non-ASCII-only text", () => {
    expect(slugifySegment("累计")).toBe("");
    expect(slugifySegment("---")).toBe("");
  });
});

describe("buildDownloadStem", () => {
  it("joins course code and chart suffix cleanly", () => {
    expect(buildDownloadStem(["MATH 222", "cumulative"])).toBe(
      "math-222-cumulative",
    );
    expect(buildDownloadStem(["MATH 222", "gpa-by-term"])).toBe(
      "math-222-gpa-by-term",
    );
  });

  it("includes instructor and term when filtered and skips undefined parts", () => {
    expect(
      buildDownloadStem(["COMP SCI 252", "BOYUAN ZOU", "Spring 2025"]),
    ).toBe("comp-sci-252-boyuan-zou-spring-2025");
    expect(buildDownloadStem(["COMP SCI 252", undefined, "Spring 2025"])).toBe(
      "comp-sci-252-spring-2025",
    );
  });

  it("handles subjects and comparisons", () => {
    expect(buildDownloadStem(["Psychology", "cumulative"])).toBe(
      "psychology-cumulative",
    );
    expect(
      buildDownloadStem(["MATH 222", "vs", "MATH 234", "gpa-by-term"]),
    ).toBe("math-222-vs-math-234-gpa-by-term");
  });

  it("falls back when all parts are empty or non-ASCII", () => {
    expect(buildDownloadStem([undefined, "", "累计"])).toBe("madgrades-chart");
    expect(buildDownloadStem(["累计"], "data")).toBe("data");
  });

  it("caps long stems at 80 characters without trailing hyphens", () => {
    const stem = buildDownloadStem([
      "COMP SCI 577",
      "A VERY LONG INSTRUCTOR NAME THAT KEEPS GOING ON AND ON FOR MANY CHARACTERS",
      "Spring 2025",
    ]);
    expect(stem.length).toBeLessThanOrEqual(80);
    expect(stem).not.toMatch(/-$/);
    expect(stem).toMatch(/^comp-sci-577-a-very-long/);
  });
});
