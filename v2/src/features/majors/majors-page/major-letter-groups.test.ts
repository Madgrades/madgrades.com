import { describe, expect, it } from "vitest";
import { majorLetterGroups } from "./major-letter-groups.ts";

const major = (name: string) => ({
  slug: name.toLowerCase(),
  name,
  degree: "BS",
  school: "",
  page: undefined,
});

describe("majorLetterGroups", () => {
  it("sorts by name and groups by first letter", () => {
    expect(
      majorLetterGroups([
        major("Economics, BA"),
        major("Computer Sciences, BS"),
        major("art, BFA"),
        major("Economics, BS"),
      ]).map((group) => [group.letter, group.items.map((m) => m.name)]),
    ).toEqual([
      ["A", ["art, BFA"]],
      ["C", ["Computer Sciences, BS"]],
      ["E", ["Economics, BA", "Economics, BS"]],
    ]);
  });
});
