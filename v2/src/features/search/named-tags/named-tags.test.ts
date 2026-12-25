import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../../i18n/i18n.ts";
import { catalogTags } from "./named-tags.fixtures.ts";
import { namedTags, namesNoTag } from "./named-tags.ts";

/** What a search names, as slugs: one list, or a list per set. */
function named(query: string, locale: RenderLocale = "en") {
  const result = withLocale(locale, () => namedTags(query, catalogTags));
  switch (result.kind) {
    case "none":
      return undefined;
    case "one":
      return result.tags.map((d) => d.slug);
    case "several":
      return result.sets.map((set) => set.map((d) => d.slug));
  }
}
const humanities = ["core-gened/humanities-and-arts", "breadth/humanities"];
const commB = "comm-qr/communication-b";
const ethnic = "ethnic-st/ethnic-studies";

describe("namedTags", () => {
  it.each([
    ["comm b humanities", [[commB, "breadth/humanities"]]],
    ["Humanities & Communication B courses", [["breadth/humanities", commB]]],
    ["ethnic studies comm b", [[ethnic, commB]]],
    ["humanities that meet ethnic studies", [["breadth/humanities", ethnic]]],
    // A level goes with either set of requirements.
    [
      "humanities elementary",
      [
        ["breadth/humanities", "level/elementary"],
        ["core-gened/humanities-and-arts", "level/elementary"],
      ],
    ],
    // One from each set of requirements is still what was asked.
    ["civics ethnic studies", [["core-gened/civics-and-perspectives", ethnic]]],
  ])("reads several requirements in %s", (query, sets) => {
    expect(named(query)).toEqual(sets);
  });

  it("reads 'gen ed' as Core GenEd, or as an older tag's older name", () => {
    expect(named("gen ed comm b")).toEqual([commB]);
    expect(named("gen ed ethnic studies")).toEqual([ethnic]);
    expect(named("gen ed humanities credit")).toEqual([humanities[0]]);
  });

  it.each([
    ["族裔研究", "zh-CN", [ethnic]],
    ["民族研究", "zh-CN", [ethnic]],
    ["人文", "zh-CN", humanities],
    ["简单的人文课", "zh-CN", humanities],
    [
      "定量推理",
      "zh-CN",
      ["comm-qr/quantitative-reasoning-a", "comm-qr/quantitative-reasoning-b"],
    ],
    [
      "通识教育",
      "zh-CN",
      [humanities[0], "core-gened/civics-and-perspectives"],
    ],
    ["沟通B人文课程", "zh-CN", [[commB, "breadth/humanities"]]],
    ["estudios etnicos", "es", [ethnic]],
    ["Humanidades", "es", humanities],
    ["comunicación B y literatura", "es", [[commB, "breadth/literature"]]],
    // English names still work.
    ["comm b humanities", "zh-CN", [[commB, "breadth/humanities"]]],
  ] as const)("finds %s in %s", (query, locale, slugs) => {
    expect(named(query, locale)).toEqual(slugs);
  });

  it.each([
    "comm b history",
    "advanced communication",
    "literature of japan",
    "commerce",
    "humanitiesx",
    "族裔研究",
    "",
  ])("leaves %j to the course search", (query) => {
    expect(named(query)).toBeUndefined();
  });
});

describe("namesNoTag", () => {
  it("says a letter left beside filler names nothing", () => {
    expect(namesNoTag("easy a")).toBe(true);
    expect(namesNoTag("easy A courses")).toBe(true);
    for (const query of ["comm a", "easy gen eds", "qr a", "人文"]) {
      expect(namesNoTag(query)).toBe(false);
    }
  });
});
