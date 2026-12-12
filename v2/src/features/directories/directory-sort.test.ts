import { describe, expect, it } from "vitest";
import { termFromCode } from "../../domain/terms/term.ts";
import {
  directorySortParam,
  exploreSortOf,
  sortEntries,
  sortUrlValue,
} from "./directory-sort.ts";

const entry = (
  name: string,
  graded: number,
  courseCount: number,
  lastTermCode: number | undefined,
) => ({
  name,
  graded,
  courseCount,
  lastTerm: lastTermCode === undefined ? undefined : termFromCode(lastTermCode),
});

const entries = [
  entry("Zoology", 500, 40, 1252),
  entry("anthropology", 900, 40, 1244),
  entry("Botany", 900, 12, undefined),
  entry("Chemistry", 2000, 80, 1252),
];
const names = (sorted: readonly { name: string }[]) =>
  sorted.map((e) => e.name);

describe("sortEntries", () => {
  it("sorts names A to Z ignoring case", () => {
    expect(names(sortEntries(entries, "name", "en"))).toEqual([
      "anthropology",
      "Botany",
      "Chemistry",
      "Zoology",
    ]);
  });

  it("sorts by students, most first, ties A to Z", () => {
    expect(names(sortEntries(entries, "students", "en"))).toEqual([
      "Chemistry",
      "anthropology",
      "Botany",
      "Zoology",
    ]);
  });

  it("sorts by courses, most first, ties A to Z", () => {
    expect(names(sortEntries(entries, "courses", "en"))).toEqual([
      "Chemistry",
      "anthropology",
      "Zoology",
      "Botany",
    ]);
  });

  it("sorts by the newest term, never taught last", () => {
    expect(names(sortEntries(entries, "recent", "en"))).toEqual([
      "Chemistry",
      "Zoology",
      "anthropology",
      "Botany",
    ]);
  });

  it("leaves its input alone", () => {
    const before = names(entries);
    sortEntries(entries, "students", "en");
    expect(names(entries)).toEqual(before);
  });
});

describe("directorySortParam", () => {
  it("reads a sort, or else the page's default", () => {
    expect(
      directorySortParam(new URLSearchParams("sort=courses"), "name"),
    ).toBe("courses");
    expect(directorySortParam(new URLSearchParams(""), "students")).toBe(
      "students",
    );
    expect(directorySortParam(new URLSearchParams("sort=gpa"), "name")).toBe(
      "name",
    );
  });

  it("reads v1's grade total sort as students", () => {
    expect(
      directorySortParam(new URLSearchParams("sort=gpa_total"), "name"),
    ).toBe("students");
  });
});

describe("sortUrlValue", () => {
  it("leaves the default out of URLs", () => {
    expect(sortUrlValue("name", "name")).toBeUndefined();
    expect(sortUrlValue("recent", "name")).toBe("recent");
  });
});

describe("exploreSortOf", () => {
  it("sorts names ascending and everything else largest first", () => {
    expect(exploreSortOf("name")).toEqual({ sort: "name", ascending: true });
    expect(exploreSortOf("students")).toEqual({
      sort: "graded",
      ascending: false,
    });
    expect(exploreSortOf("courses")).toEqual({
      sort: "courses",
      ascending: false,
    });
    expect(exploreSortOf("recent")).toEqual({
      sort: "lastTerm",
      ascending: false,
    });
  });
});
