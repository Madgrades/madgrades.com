import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import type { InstructorSummary } from "./instructor-summaries.ts";
import { instructorTilesMarkup } from "./instructor-tiles.ts";

const links = {
  filterHref: () => "/courses/x",
  profileHref: () => "/instructors/x",
};

function instructor(
  id: string,
  counts: Partial<Record<"A" | "AB" | "B" | "BC" | "C" | "D" | "F", number>>,
): InstructorSummary {
  return {
    id,
    name: `Instructor ${id}`,
    years: undefined,
    termCount: undefined,
    grades: gradesFromCounts({
      A: 0,
      AB: 0,
      B: 0,
      BC: 0,
      C: 0,
      D: 0,
      F: 0,
      ...counts,
    }),
  };
}

const labelsIn = (html: string) =>
  [...html.matchAll(/<text [^>]*>([A-Z]+)<\/text>/g)].map((match) => match[1]);

describe("instructorTilesMarkup", () => {
  it("draws every chart's bars alike, with one shared axis by reference", () => {
    const { axes, tiles } = withLocale("en", () =>
      instructorTilesMarkup(
        [
          instructor("1", { A: 50, B: 10 }),
          instructor("2", { A: 10, BC: 50 }),
          instructor("3", { A: 60, C: 10 }),
        ],
        undefined,
        links,
      ),
    );
    // One axis with every grade's label, drawn by reference by each chart.
    const axisIds = [...(axes?.html ?? "").matchAll(/<g id="([^"]+)">/g)].map(
      (match) => match[1],
    );
    expect(axisIds).toEqual(["ci-axis"]);
    expect(labelsIn(axes?.html ?? "")).toEqual([
      "A",
      "AB",
      "B",
      "BC",
      "C",
      "D",
      "F",
    ]);
    const charts =
      tiles.html.match(/<svg class="gc ci-chart".*?<\/svg>/g) ?? [];
    expect(charts).toHaveLength(3);
    for (const chart of charts) {
      expect(chart).toContain('<use href="#ci-axis"/>');
      // The most common grade reads as the typical grade and conflicts
      // with the average, so no bar or label is singled out.
      expect(labelsIn(chart)).toEqual([]);
      for (const rect of chart.match(/<rect[^>]*>/g) ?? []) {
        expect(rect).toContain('class="gc-bar"');
      }
      expect(chart).not.toContain("most common");
    }
  });

  it("labels a chart with every grade's share", () => {
    const { tiles } = withLocale("en", () =>
      instructorTilesMarkup(
        [instructor("1", { A: 50, B: 30, C: 20 })],
        undefined,
        links,
      ),
    );
    expect(tiles.html).toContain(
      'aria-label="Instructor 1: A 50%, AB 0%, B 30%, BC 0%, C 20%, D 0%, F 0%"',
    );
  });

  it("fades a chart with few grades", () => {
    const { tiles } = withLocale("en", () =>
      instructorTilesMarkup(
        [instructor("1", { A: 5, B: 1 })],
        undefined,
        links,
      ),
    );
    expect(tiles.html).toContain('<svg class="gc ci-chart is-few"');
  });

  it("defines no axes when no tile has grades", () => {
    const { axes } = instructorTilesMarkup(
      [{ ...instructor("1", {}), grades: { kind: "none" } }],
      undefined,
      links,
    );
    expect(axes).toBeUndefined();
  });
});
