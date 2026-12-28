import { describe, expect, it } from "vitest";
import {
  catalogNotes,
  closingLast,
  honorsSections,
  nextProgramPage,
} from "./catalog-notes.ts";

const edition = "guide-catalog:ay:2026-27:2";

describe("catalogNotes", () => {
  it("says a closing major's last term, its end and what replaces it", () => {
    expect(catalogNotes(edition, "animal-sciences-bs").admissions).toEqual({
      kind: "ending",
      lastAdmits: { season: "spring", year: 2024 },
      discontinued: { season: "fall", year: 2028 },
      instead: ["animal-and-veterinary-biosciences-bs"],
    });
  });

  it("says a read edition has no notice", () => {
    expect(catalogNotes(edition, "economics-bs")).toEqual({
      admissions: { kind: "no-notice" },
      online: false,
      entry: undefined,
      renamed: undefined,
      samplePlan: true,
    });
  });

  it("claims nothing about an edition nobody has read", () => {
    expect(
      catalogNotes("guide-catalog:ay:2027-28:1", "animal-sciences-bs"),
    ).toEqual({
      admissions: { kind: "unchecked" },
      online: false,
      entry: undefined,
      renamed: undefined,
      samplePlan: false,
    });
  });

  it("knows online degrees, who a program is for and new names", () => {
    expect(catalogNotes(edition, "applied-social-science-bls").online).toBe(
      true,
    );
    expect(
      catalogNotes(edition, "nursing-bsn-collaborative-program").entry,
    ).toBe("registered-nurse");
    expect(
      catalogNotes(edition, "life-sciences-communication-bs").renamed,
    ).toEqual({
      name: "Science Communication BS",
      from: { season: "fall", year: 2027 },
    });
    expect(catalogNotes(edition, "music-ba").samplePlan).toBe(false);
  });
});

describe("nextProgramPage", () => {
  it("is set only where the data joins two programs", () => {
    expect(nextProgramPage(edition, "microbiology-bs-l-s")).toBe(1232);
    expect(nextProgramPage(edition, "economics-bs")).toBeUndefined();
    expect(nextProgramPage("newer", "microbiology-bs-l-s")).toBeUndefined();
  });
});

describe("honorsSections", () => {
  it("names an edition's lists only honors students need", () => {
    expect(honorsSections(edition, "biochemistry-bs-cals")).toContain("Math");
    expect(honorsSections(edition, "economics-bs")).toEqual([]);
    expect(honorsSections("newer", "biochemistry-bs-cals")).toEqual([]);
  });
});

describe("closingLast", () => {
  it("puts majors that take no new students last, keeping the order", () => {
    const major = (slug: string) => ({
      slug,
      notes: catalogNotes(edition, slug),
    });
    expect(
      closingLast(
        ["animal-sciences-bs", "genetics-bs", "economics-bs"].map(major),
      ).map(({ slug }) => slug),
    ).toEqual(["genetics-bs", "economics-bs", "animal-sciences-bs"]);
  });
});
