import { describe, expect, it } from "vitest";
import type { DesignationList } from "../../../domain/course/course-tags.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import { designationGroups } from "./designation-groups.ts";

const designation = (
  category: string,
  value: string,
  slug: string,
): DesignationList => ({ slug, category, value, courseCount: 1 });

// In the API's order, the most courses first.
const all: readonly DesignationList[] = [
  designation(
    "Grad 50%",
    "Counts toward 50% graduate coursework requirement",
    "grad-50/counts",
  ),
  designation(
    "L&S Credit",
    "L&S Liberal Arts and Science",
    "l-and-s-credit/l-and-s",
  ),
  designation("Level", "Intermediate", "level/intermediate"),
  designation("Level", "Advanced", "level/advanced"),
  designation(
    "Core GenEd",
    "Humanities & Arts",
    "core-gened/humanities-and-arts",
  ),
  designation("Level", "Elementary", "level/elementary"),
  designation("Breadth", "Humanities", "breadth/humanities"),
  designation("Breadth", "Literature", "breadth/literature"),
  designation(
    "Comm QR",
    "Quantitative Reasoning B",
    "comm-qr/quantitative-reasoning-b",
  ),
  designation("Comm QR", "Communication A", "comm-qr/communication-a"),
  designation("Basket Weaving", "Advanced", "basket-weaving/advanced"),
];

const groups = (selected: readonly string[] = []) =>
  withLocale("en", () => designationGroups(all, selected));

describe("designationGroups", () => {
  it("groups by category, requirements first, by the course page's names", () => {
    expect(groups().map((g) => g.label)).toEqual([
      "Core GenEd",
      "Communication and Quantitative Reasoning",
      "Breadth",
      "Level",
      "L&S credit",
      "Graduate work",
      "Basket Weaving",
    ]);
  });

  it("orders Level by how advanced and keeps the API's order elsewhere", () => {
    const labels = (category: string) =>
      groups()
        .find((g) => g.category === category)
        ?.options.map((o) => o.label);
    expect(labels("Level")).toEqual(["Elementary", "Intermediate", "Advanced"]);
    expect(labels("Breadth")).toEqual(["Humanities", "Literature"]);
    expect(labels("Comm QR")).toEqual([
      "Communication A",
      "Quantitative Reasoning B",
    ]);
    // L&S credit's value reads as the course page's sentence.
    expect(labels("L&S Credit")).toEqual([
      "Counts as liberal arts and science credit",
    ]);
  });

  it("checks the selected slugs and counts them per group", () => {
    const picked = groups([
      "breadth/literature",
      "level/advanced",
      "breadth/humanities",
    ]);
    const breadth = picked.find((g) => g.category === "Breadth");
    expect(breadth?.selected).toBe(2);
    expect(breadth?.options.every((o) => o.selected)).toBe(true);
    expect(picked.find((g) => g.category === "Level")?.selected).toBe(1);
    expect(picked.find((g) => g.category === "Core GenEd")?.selected).toBe(0);
  });

  it("says who each requirement is for, and glosses names that aren't obvious", () => {
    const gloss = (category: string) =>
      groups().find((g) => g.category === category)?.gloss;
    expect(gloss("Core GenEd")).toBe(
      "For students who started college in Summer 2026 or later",
    );
    for (const category of ["Breadth", "Comm QR"]) {
      expect(gloss(category)).toBe(
        "For students who started college before Summer 2026, and for many degrees",
      );
    }
    expect(gloss("Level")).toBe(
      "How advanced the course is, as the College of Letters & Science rates it",
    );
    expect(gloss("Basket Weaving")).toBeUndefined();
  });

  it("leaves out Honors Optional, which the catalog prints for one course", () => {
    const honors = [
      designation("Honors", "Honors Only Courses (H)", "honors/only"),
      designation("Honors", "Honors Optional (%)", "honors/optional"),
    ];
    const group = withLocale("en", () => designationGroups(honors, []))[0];
    expect(group?.options.map((o) => o.value)).toEqual(["honors/only"]);
  });

  it("is empty without the designations", () => {
    expect(
      withLocale("en", () => designationGroups([], ["level/advanced"])),
    ).toEqual([]);
  });
});
