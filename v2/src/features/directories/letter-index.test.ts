import { describe, expect, it } from "vitest";
import { groupByLetter, initialLetter, letterParam } from "./letter-index.ts";

describe("letterParam", () => {
  it("parses a single letter case-insensitively and ignores other values", () => {
    expect(letterParam(new URLSearchParams("letter=m"))).toBe("M");
    expect(letterParam(new URLSearchParams("letter=Z"))).toBe("Z");
    expect(letterParam(new URLSearchParams("letter=ab"))).toBeUndefined();
    expect(letterParam(new URLSearchParams("letter=1"))).toBeUndefined();
    expect(letterParam(new URLSearchParams(""))).toBeUndefined();
  });
});

describe("initialLetter", () => {
  it("normalizes accents and falls back to # for non-letters", () => {
    expect(initialLetter("Economics")).toBe("E");
    expect(initialLetter("Écriture")).toBe("E");
    expect(initialLetter("4-H Youth")).toBe("#");
  });
});

describe("groupByLetter", () => {
  it("sorts items A to Z with Intl.Collator and groups by initial letter", () => {
    const groups = groupByLetter(
      [
        { name: "Mathematics" },
        { name: "Astronomy" },
        { name: "Anthropology" },
      ],
      "en",
    );
    expect(groups.map((g) => g.letter)).toEqual(["A", "M"]);
    expect(groups[0]?.items.map((i) => i.name)).toEqual([
      "Anthropology",
      "Astronomy",
    ]);
  });
});
