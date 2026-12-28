import { describe, expect, it } from "vitest";
import { cleaned, guideText } from "./guide-text.ts";

const paragraph = (text: string) => ({ kind: "paragraph", text });
const bullets = (...items: string[]) => ({ kind: "bullets", items });
const numbers = (start: number, ...items: string[]) => ({
  kind: "numbers",
  start,
  items,
});

describe("guideText", () => {
  it("leaves a plain sentence whole", () => {
    expect(guideText("Take two courses.")).toEqual([
      paragraph("Take two courses."),
    ]);
  });

  it("makes a list of bullets in one line", () => {
    expect(
      guideText("Take 24 credits. \u2022 One lab \u2022 One seminar, or"),
    ).toEqual([
      paragraph("Take 24 credits."),
      bullets("One lab", "One seminar, or"),
    ]);
  });

  it("makes a list of numbers in one line", () => {
    expect(
      guideText("Complete 1 of 2 focus areas: 1. Turf 2. Soil (see below)"),
    ).toEqual([
      paragraph("Complete 1 of 2 focus areas:"),
      numbers(1, "Turf", "Soil (see below)"),
    ]);
  });

  it("keeps paragraphs, and ends a list at a line of its own", () => {
    expect(
      guideText("First.\n\u2022 a\n\u2022 b\nThen.\n1. one\n2. two\nLast."),
    ).toEqual([
      paragraph("First."),
      bullets("a", "b"),
      paragraph("Then."),
      numbers(1, "one", "two"),
      paragraph("Last."),
    ]);
  });

  it("goes on counting after bullets inside an item", () => {
    expect(guideText("1. Core\n\u2022 a\n\u2022 b\n2. Depth")).toEqual([
      numbers(1, "Core"),
      bullets("a", "b"),
      numbers(2, "Depth"),
    ]);
  });

  it.each([
    "1. Directed Study\u20143 credits from",
    "Take HISTORY 1. Then take 2. in spring",
    "Keep a 2.5 GPA in 3. Courses",
    "Topics include 1) Water, 2) Air",
    "Finish MATH 221. 2. A second course",
  ])("finds no list in %j", (text) => {
    expect(guideText(text)).toEqual([paragraph(text)]);
  });

  it("loses no words", () => {
    const text =
      "1. Core \u2022 a \u2022 b 2. Depth: 1. X 2. Y\nEnd 3. here \u2022 c";
    const letters = (words: string) => words.replace(/[^a-z]/gi, "");
    const shown = guideText(text)
      .flatMap((block) =>
        block.kind === "paragraph" ? [block.text] : block.items,
      )
      .join(" ");
    expect(letters(shown)).toBe(letters(text));
  });
});

describe("cleaned", () => {
  it("drops addresses and page references, and keeps lines", () => {
    expect(cleaned("See  this (p. 287)\n\n  Then (https://x.edu/) that ")).toBe(
      "See this\nThen that",
    );
  });
});
