import { describe, expect, it } from "vitest";
import { keptOutKey, standingCondition } from "./standing.ts";
import { isTicked } from "./ticks.ts";

const minimum = (...levels: string[]) => standingCondition(levels, false);
const only = (...levels: string[]) => standingCondition(levels, true);
type Standing = ReturnType<typeof standingCondition>;

const all: readonly (readonly [string, Standing])[] = [
  ["first-year", minimum("first-year")],
  ["freshman", minimum("freshman")],
  ["sophomore", minimum("sophomore")],
  ["junior", minimum("junior")],
  ["senior", minimum("senior")],
  ["graduate/professional", minimum("graduate/professional")],
  ["graduate", minimum("graduate")],
  ["professional", minimum("professional")],
  ["special student", minimum("special student")],
  ["first-year only", only("first-year")],
  ["freshman or sophomore only", only("freshman", "sophomore")],
  ["junior or senior only", only("junior", "senior")],
  ["senior only", only("senior")],
];

describe("standingCondition", () => {
  // Every standing a check on the first also makes true.
  it.each([
    ["first-year", ["freshman"]],
    ["freshman", ["first-year"]],
    ["sophomore", ["first-year", "freshman"]],
    ["junior", ["first-year", "freshman", "sophomore"]],
    ["senior", ["first-year", "freshman", "sophomore", "junior"]],
    [
      "graduate/professional",
      ["first-year", "freshman", "sophomore", "junior", "senior"],
    ],
    [
      "graduate",
      [
        "first-year",
        "freshman",
        "sophomore",
        "junior",
        "senior",
        "graduate/professional",
      ],
    ],
    // The Guide names special students for sophomore standing, not above it.
    ["special student", ["first-year", "freshman", "sophomore"]],
    ["first-year only", ["first-year", "freshman"]],
    ["freshman or sophomore only", ["first-year", "freshman"]],
    [
      "junior or senior only",
      ["first-year", "freshman", "sophomore", "junior"],
    ],
    [
      "senior only",
      [
        "first-year",
        "freshman",
        "sophomore",
        "junior",
        "senior",
        "junior or senior only",
      ],
    ],
  ])("counts a check on %s for the standings below it", (name, others) => {
    const checked = all.find(([label]) => label === name)?.[1].key ?? "";
    expect(
      all
        .filter(([, standing]) => isTicked(standing.key, new Set([checked])))
        .map(([label]) => label)
        .sort(),
    ).toEqual([name, ...others].sort());
  });

  it.each([
    ["sophomore", "sophomore"],
    ["junior", "junior"],
    ["graduate-professional", "graduate/professional"],
  ])("still counts a check stored as standing:%s", (stored, level) => {
    expect(isTicked(minimum(level).key, new Set([`standing:${stored}`]))).toBe(
      true,
    );
  });

  it.each([
    [minimum("sophomore"), ["sophomore"], "or-higher"],
    [minimum("senior"), ["senior"], "or-higher"],
    [minimum("junior", "senior"), ["junior"], "or-higher"],
    [minimum("junior", "graduate/professional"), ["junior"], "or-higher"],
    [
      minimum("graduate/professional", "special student"),
      ["graduate/professional", "special student"],
      "as-named",
    ],
    [only("junior", "senior"), ["junior", "senior"], "only"],
  ] as const)("names the lowest standings: %o", (standing, levels, reach) => {
    expect(standing.condition).toEqual({ kind: "standing", levels, reach });
  });

  // The Guide counts standing in credits, so a first-year student can have
  // junior standing: a check on the longer list doesn't prove the shorter.
  it("doesn't count first-year as freshman where the Guide says only", () => {
    const longer = only("first-year", "freshman", "sophomore").key;
    const shorter = only("freshman", "sophomore").key;
    expect(isTicked(shorter, new Set([longer]))).toBe(false);
    expect(isTicked(longer, new Set([shorter]))).toBe(true);
  });

  it("leaves out graduates where they have a condition of their own", () => {
    const junior = standingCondition(["junior"], false, true);
    const counts = (key: string) => isTicked(junior.key, new Set([key]));
    expect(junior.condition).toEqual({
      kind: "standing",
      levels: ["junior", "senior"],
      reach: "as-named",
    });
    expect(counts(minimum("graduate/professional").key)).toBe(false);
    expect(counts(minimum("junior").key)).toBe(false);
    expect(counts(only("senior").key)).toBe(true);
    expect(isTicked(minimum("sophomore").key, new Set([junior.key]))).toBe(
      true,
    );
  });
});

describe("keptOutKey", () => {
  const keepsOut = (words: string, standing: Standing) =>
    isTicked(keptOutKey(words) ?? "", new Set([standing.key]));

  it("is met by a check on the standing kept out, and no broader one", () => {
    const words = "Not open to graduate/professional students";
    expect(keepsOut(words, minimum("graduate/professional"))).toBe(true);
    expect(keepsOut(words, minimum("graduate"))).toBe(true);
    expect(keepsOut(words, minimum("sophomore"))).toBe(false);
    expect(
      keepsOut("not open to special students", minimum("special student")),
    ).toBe(true);
  });

  it("holds the shared box when only graduates are named", () => {
    expect(
      keepsOut(
        "Not open to graduate students",
        minimum("graduate/professional"),
      ),
    ).toBe(true);
  });

  it("is of standings alone, never of a program or a course", () => {
    expect(
      keptOutKey("Not open to students declared in an MBA program"),
    ).toBeUndefined();
  });
});
