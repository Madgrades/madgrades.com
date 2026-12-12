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

  it("passes main's clone paired anew once one of its three copies goes", () => {
    const share = "  cursor: pointer;\n  touch-action: manipulation;";
    const onMain: Clone = {
      files: ["ui/share-button/share-button.astro", "islands/a/a.css"],
      lines: 12,
      firstStart: 80,
      secondStart: 450,
      fragment: `  padding: 0;\n${share}\n  transition: none;`,
    };
    const paired: Clone = {
      files: ["ui/share-button/share-button.astro", "ui/theme/theme.astro"],
      lines: 8,
      firstStart: 88,
      secondStart: 271,
      fragment: share.replace(/ {2}/g, "    "),
    };
    expect(newClones([paired], [onMain])).toEqual([]);
    expect(
      newClones([{ ...paired, fragment: "  cursor: wait;" }], [onMain]),
    ).toEqual([{ ...paired, fragment: "  cursor: wait;" }]);
  });
});
