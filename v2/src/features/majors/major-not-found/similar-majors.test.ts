import { describe, expect, it } from "vitest";
import { catalogNotes } from "../../../domain/program/catalog-notes.ts";
import type { MajorSummary } from "../../../domain/program/major.ts";
import { similarMajors } from "./similar-majors.ts";

const major = (slug: string, name: string, school = ""): MajorSummary => ({
  slug,
  name,
  degree: "BS",
  school,
  page: undefined,
  notes: catalogNotes("guide-catalog:ay:2026-27:2", slug),
});
const majors = [
  major("animal-sciences-bs", "Animal Sciences, BS"),
  major("animal-biology-bs", "Animal Biology, BS"),
  major("computer-sciences-ba", "Computer Sciences, BA"),
  major("computer-sciences-bs", "Computer Sciences, BS"),
];
const found = (slug: string) =>
  similarMajors(slug, majors, []).map((similar) => similar.slug);

describe("similarMajors", () => {
  it("finds the majors of a certificate's or old major's name", () => {
    expect(found("computer-sciences-certificate")).toEqual([
      "computer-sciences-ba",
      "computer-sciences-bs",
    ]);
    expect(found("dance-bs")).toEqual([]);
  });

  it("puts majors that are closing last", () => {
    expect(found("animal-bs")).toEqual([
      "animal-biology-bs",
      "animal-sciences-bs",
    ]);
  });

  it("suggests 6 at most", () => {
    const many = Array.from({ length: 9 }, (_, index) =>
      major(`dance-${String(index)}`, `Dance ${String(index)}`),
    );
    expect(similarMajors("dance-bs", many, [])).toHaveLength(6);
  });
});
