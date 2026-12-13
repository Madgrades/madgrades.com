import { describe, expect, it } from "vitest";
import { type Clone, growthMargin, newClones } from "./new-clones.ts";

const pages: readonly [string, string] = [
  "features/instructor/instructor-page/instructor-page.astro",
  "features/subject/subject-page/subject-page.astro",
];

function clone(
  lines: number,
  firstStart = 367,
  files: readonly [string, string] = pages,
): Clone {
  return {
    files,
    lines,
    firstStart,
    secondStart: 728,
    fragment: `block ${String(lines)} at ${String(firstStart)}`,
  };
}

describe("newClones", () => {
  it("passes a clone main has, moved by lines added above it", () => {
    expect(newClones([clone(248, 380)], [clone(248, 367)])).toEqual([]);
  });

  it("passes a clone main has, with lines added inside it", () => {
    expect(newClones([clone(248 + growthMargin)], [clone(248)])).toEqual([]);
  });

  it("passes a clone main has, split in two by an edit inside it", () => {
    expect(newClones([clone(150), clone(97, 520)], [clone(248)])).toEqual([]);
  });

  it("passes the same files listed in the other order", () => {
    expect(
      newClones([clone(248, 367, [pages[1], pages[0]])], [clone(248)]),
    ).toEqual([]);
  });

  it("fails a second block pasted between files that share a clone", () => {
    const pasted = clone(40, 900);
    expect(newClones([clone(248), pasted], [clone(248)])).toEqual([pasted]);
  });

  it("fails a clone that grew past the margin", () => {
    const grown = clone(248 + growthMargin + 30);
    expect(newClones([grown], [clone(248)])).toEqual([grown]);
  });

  it("fails a clone between files that share none on main", () => {
    const fresh = clone(50, 1, ["ui/a/a.astro", "ui/b/b.astro"]);
    expect(newClones([fresh], [clone(248)])).toEqual([fresh]);
  });

  describe("a block main has in three places", () => {
    const block = "  cursor: pointer;\n  touch-action: manipulation;";
    const onMain = (other: string, firstStart: number): Clone => ({
      files: ["islands/a/a.css", other],
      lines: 12,
      firstStart,
      secondStart: 80,
      fragment: `  padding: 0;\n${block}\n  transition: none;`,
    });
    const base = [
      onMain("ui/share-button/share-button.astro", 450),
      onMain("ui/theme/theme.astro", 470),
    ];
    const paired = (files: readonly [string, string]): Clone => ({
      files,
      lines: 8,
      firstStart: 88,
      secondStart: 271,
      fragment: block.replace(/ {2}/g, "    "),
    });

    it("passes the two copies left paired anew once the third goes", () => {
      expect(
        newClones(
          [
            paired([
              "ui/share-button/share-button.astro",
              "ui/theme/theme.astro",
            ]),
          ],
          base,
        ),
      ).toEqual([]);
    });

    it("fails a fourth copy pasted into a new file", () => {
      const pasted = paired([
        "ui/share-button/share-button.astro",
        "ui/new/new.css",
      ]);
      expect(newClones([pasted], base)).toEqual([pasted]);
    });

    it("fails a second copy pasted inside a file that has one", () => {
      const pasted = paired(["ui/theme/theme.astro", "ui/theme/theme.astro"]);
      expect(newClones([pasted], base)).toEqual([pasted]);
    });
  });
});
