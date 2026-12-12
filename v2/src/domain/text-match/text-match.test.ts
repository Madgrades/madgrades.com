import { describe, expect, it } from "vitest";
import {
  markSegments,
  matchRows,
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
  matchRows(subjects, query).flatMap((match, index) =>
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
    const matches = matchRows(subjects, "  ");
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
    const [cs] = matchRows([subjects[0]], "comp sci");
    expect(marked(subjects[0], cs)).toEqual([
      ["COMP", "SCI"],
      ["Comp", "Sci"],
      [],
    ]);
  });

  it("ignores case and accents both ways", () => {
    expect(names("ESPANOL")).toEqual(["Español y Portugués"]);
    expect(names("portugués")).toEqual(["Español y Portugués"]);
    const [spanish] = matchRows([subjects[6]], "espanol");
    expect(marked(subjects[6], spanish)[1]).toEqual(["Español"]);
  });

  it("matches codes without spaces and their initials", () => {
    expect(names("compsci")).toEqual(["Computer Sciences"]);
    expect(names("cs")).toEqual(["Computer Sciences", "Consumer Science"]);
    expect(names("ece")).toEqual(["Electrical and Computer Engineering"]);
    const [cs] = matchRows([subjects[0]], "cs");
    expect(marked(subjects[0], cs)[0]).toEqual(["C", "S"]);
  });

  it("forgives one typo from 4 letters, a swap included, and marks the word", () => {
    const matches = matchRows(subjects, "computer scei");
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
