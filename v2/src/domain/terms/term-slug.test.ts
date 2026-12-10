import { describe, expect, it } from "vitest";
import type { Term } from "./term.ts";
import {
  academicYearLabel,
  academicYearStart,
  findTermByParam,
  parseTermSlug,
  termPath,
  termSlug,
} from "./term-slug.ts";

const fall2026: Term = {
  code: 1272,
  season: "fall",
  year: 2026,
  label: "Fall 2026",
};
const spring2026: Term = {
  code: 1264,
  season: "spring",
  year: 2026,
  label: "Spring 2026",
};
const summer2026: Term = {
  code: 1266,
  season: "summer",
  year: 2026,
  label: "Summer 2026",
};
const fall1996: Term = {
  code: 972,
  season: "fall",
  year: 1996,
  label: "Fall 1996",
};

const terms = new Map<number, Term>([
  [fall2026.code, fall2026],
  [spring2026.code, spring2026],
  [summer2026.code, summer2026],
  [fall1996.code, fall1996],
]);

describe("termSlug and termPath", () => {
  it("formats canonical slugs and paths", () => {
    expect(termSlug(fall2026)).toBe("fall-2026");
    expect(termSlug(spring2026)).toBe("spring-2026");
    expect(termPath(fall1996)).toBe("/terms/fall-1996");
  });
});

describe("parseTermSlug", () => {
  it("parses valid slugs regardless of case", () => {
    expect(parseTermSlug("spring-2026")).toEqual({
      season: "spring",
      year: 2026,
    });
    expect(parseTermSlug("Fall-1996")).toEqual({ season: "fall", year: 1996 });
    expect(parseTermSlug("SUMMER-2026")).toEqual({
      season: "summer",
      year: 2026,
    });
  });

  it("rejects unknown seasons and malformed slugs", () => {
    expect(parseTermSlug("winter-2026")).toBeUndefined();
    expect(parseTermSlug("fall-26")).toBeUndefined();
    expect(parseTermSlug("2026-fall")).toBeUndefined();
    expect(parseTermSlug("")).toBeUndefined();
  });
});

describe("findTermByParam", () => {
  it("matches canonical slugs", () => {
    expect(findTermByParam(terms, "spring-2026")).toEqual({
      term: spring2026,
      canonical: true,
    });
  });

  it("marks mixed-case slugs and numeric term codes as non-canonical", () => {
    expect(findTermByParam(terms, "Spring-2026")).toEqual({
      term: spring2026,
      canonical: false,
    });
    expect(findTermByParam(terms, "1264")).toEqual({
      term: spring2026,
      canonical: false,
    });
    expect(findTermByParam(terms, "972")).toEqual({
      term: fall1996,
      canonical: false,
    });
  });

  it("returns undefined for unknown terms", () => {
    expect(findTermByParam(terms, "fall-2099")).toBeUndefined();
    expect(findTermByParam(terms, "9999")).toBeUndefined();
    expect(findTermByParam(terms, "nonsense")).toBeUndefined();
  });
});

describe("academicYearStart and academicYearLabel", () => {
  it("groups Fall with the next calendar year's Spring and Summer", () => {
    expect(academicYearStart(fall2026)).toBe(2026);
    expect(academicYearStart(spring2026)).toBe(2025);
    expect(academicYearStart(summer2026)).toBe(2025);
    expect(academicYearStart(fall1996)).toBe(1996);
    expect(academicYearLabel(2025)).toBe("2025-2026");
  });
});
