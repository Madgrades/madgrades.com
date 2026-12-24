import { describe, expect, it } from "vitest";
import {
  markSegments,
  matchRows,
  prepareRows,
  typoDistance,
  type RowMatch,
} from "./text-match.ts";

// Code, name and number, as /subjects matches them.
const subjects = [
  ["COMP SCI", "Computer Sciences", "266"],
  ["CNSR SCI", "Consumer Science", "201"],
  ["BIOLOGY", "Biology", "155"],
  ["BIOCHEM", "Biosciences", "160"],
  ["E C E", "Electrical and Computer Engineering", "346"],
  ["MATH", "Mathematics", "600"],
  ["SPANISH", "Español y Portugués", "912"],
  ["ART", "Art", "168"],
] as const;

const names = (query: string) =>
  matchRows(prepareRows(subjects), query).flatMap((match, index) =>
    match === undefined ? [] : [subjects[index]?.[1]],
  );

/** The marked text of each field. */
const marked = (row: readonly string[], match: RowMatch | undefined) =>
  row.map((text, field) =>
    markSegments(text, match?.ranges[field] ?? [])
      .filter((segment) => segment.marked)
      .map((segment) => segment.text),
  );

describe("matchRows", () => {
  it("matches every row, marking nothing, for an empty query", () => {
    const matches = matchRows(prepareRows(subjects), "  ");
    expect(matches.every((m) => m !== undefined)).toBe(true);
    expect(matches.every((m) => m?.ranges.every((r) => r.length === 0))).toBe(
      true,
    );
  });

  it("matches word prefixes in any field, every query word", () => {
    expect(names("comp sci")).toEqual(["Computer Sciences"]);
    expect(names("computer")).toEqual([
      "Computer Sciences",
      "Electrical and Computer Engineering",
    ]);
    expect(names("sciences 266")).toEqual(["Computer Sciences"]);
    expect(names("math")).toEqual(["Mathematics"]);
  });

  it("marks the part of each word that matched", () => {
    const [cs] = matchRows(prepareRows([subjects[0]]), "comp sci");
    expect(marked(subjects[0], cs)).toEqual([
      ["COMP", "SCI"],
      ["Comp", "Sci"],
      [],
    ]);
  });

  it("ignores case and accents both ways", () => {
    expect(names("ESPANOL")).toEqual(["Español y Portugués"]);
    expect(names("portugués")).toEqual(["Español y Portugués"]);
    const [spanish] = matchRows(prepareRows([subjects[6]]), "espanol");
    expect(marked(subjects[6], spanish)[1]).toEqual(["Español"]);
  });

  it("matches codes without spaces and their initials", () => {
    expect(names("compsci")).toEqual(["Computer Sciences"]);
    expect(names("cs")).toEqual(["Computer Sciences", "Consumer Science"]);
    expect(names("ece")).toEqual(["Electrical and Computer Engineering"]);
    const [cs] = matchRows(prepareRows([subjects[0]]), "cs");
    expect(marked(subjects[0], cs)[0]).toEqual(["C", "S"]);
  });

  it("forgives one typo from 4 letters, a swap included, and marks the word", () => {
    const matches = matchRows(prepareRows(subjects), "computer scei");
    expect(names("computer scei")).toEqual(["Computer Sciences"]);
    expect(marked(subjects[0], matches[0])[1]).toEqual([
      "Computer",
      "Sciences",
    ]);
    expect(names("mathmatics")).toEqual(["Mathematics"]);
    expect(names("biloogy")).toEqual(["Biology"]);
  });

  it("forgives two typos only from 8 letters", () => {
    expect(names("electirc")).toEqual(["Electrical and Computer Engineering"]);
    expect(names("enginering")).toEqual([
      "Electrical and Computer Engineering",
    ]);
    expect(names("mtah")).toEqual(["Mathematics"]);
    expect(names("mtahs")).toEqual([]);
    expect(names("mxtx")).toEqual([]);
  });

  it("finds nothing by typo for short words or numbers", () => {
    expect(names("arx")).toEqual([]);
    expect(names("zz")).toEqual([]);
    expect(names("267")).toEqual([]);
  });

  it("tries typos only for a word that starts no word anywhere", () => {
    // "bios" starts Biosciences, so it does not also find Biology by typo.
    expect(names("bios")).toEqual(["Biosciences"]);
    expect(names("biol")).toEqual(["Biology"]);
  });
});

describe("matchRows by nickname", () => {
  const majors = prepareRows(
    [
      ["Computer Sciences, BS", "College of Letters & Science"],
      ["Economics, BS", "College of Letters & Science"],
      ["Dairy Science, BS", "College of Agricultural and Life Sciences"],
      ["Life Sciences Communication, BS", ""],
    ],
    [["COMP SCI", "L&S"], ["ECON", "L&S"], ["CALS"], []],
  );
  const found = (query: string, ignored: readonly string[] = []) =>
    matchRows(majors, query, { ignored }).flatMap((match, index) =>
      match === undefined ? [] : [index],
    );

  it("finds a row by a whole nickname, its initials or its letters", () => {
    expect(found("cs")).toEqual([0]);
    expect(found("compsci")).toEqual([0]);
    expect(found("cals")).toEqual([2]);
    expect(found("cal")).toEqual([]);
  });

  it("marks nothing for a nickname", () => {
    expect(matchRows(majors, "cals")[2]).toEqual({ ranges: [[], []] });
  });

  it("reads L&S as one word", () => {
    expect(found("L&S")).toEqual([0, 1]);
    expect(found("l & s econ")).toEqual([1]);
  });

  it("skips words that say nothing, half typed too, unless alone", () => {
    expect(found("econ major", ["major", "majors"])).toEqual([1]);
    expect(found("econ maj", ["major", "majors"])).toEqual([1]);
    expect(found("econ ma", ["major", "majors"])).toEqual([]);
    expect(found("major", ["major", "majors"])).toEqual([]);
  });
});

describe("matchRows edge cases", () => {
  it("keeps decomposed accents in their word and in the mark", () => {
    const decomposed = "Nun\u0303ez".normalize("NFD");
    const rows = prepareRows([[decomposed]]);
    const [nunez] = matchRows(rows, "nun");
    // Rows show composed text; the mark covers the whole "ñ".
    expect(marked(["Nuñez"], nunez)).toEqual([["Nuñ"]]);
    expect(matchRows(rows, "e")).toEqual([undefined]);
    expect(
      matchRows(prepareRows([["Nuñez"]]), "nun\u0303e".normalize("NFD"))[0],
    ).toBeDefined();
  });

  it("folds ligatures", () => {
    expect(
      matchRows(prepareRows([["Oﬃce of Finance"]]), "office")[0],
    ).toBeDefined();
  });

  it("matches nothing for a query with no letters or digits", () => {
    expect(matchRows(prepareRows(subjects), "&")).toEqual(
      subjects.map(() => undefined),
    );
    expect(matchRows(prepareRows(subjects), " - ")).toEqual(
      subjects.map(() => undefined),
    );
  });

  it("can decide typos row by row, for rows a search chose", () => {
    const rows = prepareRows([["WESLEY SMITH"], ["ANNA SMYTH"]]);
    expect(matchRows(rows, "smith")).toEqual([expect.anything(), undefined]);
    const [, smyth] = matchRows(rows, "smith", { typosPerRow: true });
    expect(marked(["ANNA SMYTH"], smyth)).toEqual([["SMYTH"]]);
  });
});

describe("markSegments", () => {
  it("splits text into marked and unmarked pieces that join back", () => {
    const segments = markSegments("Computer Sciences", [
      { start: 0, end: 4 },
      { start: 9, end: 12 },
    ]);
    expect(segments).toEqual([
      { text: "Comp", marked: true },
      { text: "uter ", marked: false },
      { text: "Sci", marked: true },
      { text: "ences", marked: false },
    ]);
    expect(segments.map((s) => s.text).join("")).toBe("Computer Sciences");
  });
});

describe("typoDistance", () => {
  it("counts a swap of neighbors as one typo", () => {
    expect(typoDistance("scei", "scie")).toBe(1);
    expect(typoDistance("kitten", "sitting")).toBe(3);
    expect(typoDistance("", "abc")).toBe(3);
  });
});
