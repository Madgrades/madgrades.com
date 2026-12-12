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
  it("draws every grade label once per chart, the shared ones by reference", () => {
    const { axes, tiles } = withLocale("en", () =>
      instructorTilesMarkup(
        [
          instructor("1", { A: 5, B: 1 }),
          instructor("2", { A: 1, BC: 5 }),
          instructor("3", { A: 6, C: 1 }),
        ],
        undefined,
        links,
      ),
    );
    // Only the axes a tile uses (A and BC most common), each once.
    const axisIds = [...(axes?.html ?? "").matchAll(/<g id="([^"]+)">/g)].map(
      (match) => match[1],
    );
    expect(axisIds).toEqual(["ci-axis-0", "ci-axis-3"]);
    const charts = tiles.html.match(/<svg class="ci-chart".*?<\/svg>/g) ?? [];
    expect(charts).toHaveLength(3);
    for (const chart of charts) {
      const id = /<use href="#([^"]+)"\/>/.exec(chart)?.[1];
      const axis = new RegExp(`<g id="${id ?? ""}">.*?</g>`).exec(
        axes?.html ?? "",
      )?.[0];
      expect(axis).toBeDefined();
      expect([...labelsIn(axis ?? ""), ...labelsIn(chart)].toSorted()).toEqual(
        ["A", "AB", "B", "BC", "C", "D", "F"].toSorted(),
      );
      // The most common grade's bar and label are the chart's own, marked.
      expect(chart.match(/class="(?:ci-grade )?top"/g)).toHaveLength(2);
    }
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
