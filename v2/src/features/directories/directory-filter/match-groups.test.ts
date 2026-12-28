import { describe, expect, it } from "vitest";
import { matchGroups, visibleCount } from "./match-groups.ts";

const groups = [
  {
    letter: "C",
    items: [
      { abbreviation: "COMP SCI", name: "Computer Sciences", code: "266" },
      { abbreviation: "CHEM", name: "Chemistry", code: "220" },
    ],
  },
  {
    letter: "M",
    items: [{ abbreviation: "MATH", name: "Mathematics", code: "600" }],
  },
];
const fields = (s: (typeof groups)[number]["items"][number]) => ({
  code: s.abbreviation,
  name: s.name,
  note: "",
  extra: s.code,
});

describe("matchGroups", () => {
  it("shows every row and marks nothing without a query", () => {
    const matched = matchGroups(groups, fields, "");
    expect(visibleCount(matched)).toBe(3);
    expect(matched.every((g) => g.visible)).toBe(true);
    expect(matched[0]?.items[0]?.marks).toEqual({
      code: [],
      name: [],
      note: [],
    });
  });

  it("finds a row by a nickname, and skips ignored words", () => {
    const matched = matchGroups(
      groups,
      (s) => ({ ...fields(s), nicknames: s.code === "220" ? ["CHM"] : [] }),
      "chm subject",
      ["subject"],
    );
    expect(matched.map((g) => g.items.map((item) => item.visible))).toEqual([
      [false, true],
      [false],
    ]);
  });

  it("hides rows and groups the query doesn't match and marks code and name", () => {
    const matched = matchGroups(groups, fields, "comp");
    expect(visibleCount(matched)).toBe(1);
    expect(matched.map((g) => g.visible)).toEqual([true, false]);
    expect(matched[0]?.items[0]?.marks).toEqual({
      code: [{ start: 0, end: 4 }],
      name: [{ start: 0, end: 4 }],
      note: [],
    });
    expect(matched[0]?.items[1]?.marks).toBeUndefined();
  });

  it("matches the extra text without marking it", () => {
    const matched = matchGroups(groups, fields, "600");
    expect(visibleCount(matched)).toBe(1);
    expect(matched[1]?.items[0]?.marks).toEqual({
      code: [],
      name: [],
      note: [],
    });
  });
});
