import { describe, expect, it } from "vitest";
import type { GpaPoint } from "../../../domain/course/course-view.ts";
import type { TermSource } from "../../../domain/course/term-source.ts";
import type { GradeCounts } from "../../../domain/grades/grades.ts";
import { courseSourcesBlocks, sourcesAnchors } from "./course-sources.ts";

const fall2018 = {
  code: 1192,
  season: "fall",
  year: 2018,
  label: "Fall 2018",
} as const;
const fall2024 = {
  code: 1252,
  season: "fall",
  year: 2024,
  label: "Fall 2024",
} as const;
const spring2026 = {
  code: 1264,
  season: "spring",
  year: 2026,
  label: "Spring 2026",
} as const;

const allAs: GradeCounts = { A: 10, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0 };
const allBs: GradeCounts = { A: 0, AB: 0, B: 10, BC: 0, C: 0, D: 0, F: 0 };

function source(termCode: number): TermSource {
  return {
    termCode,
    pdfPageStart: 10,
    pdfPageEnd: 11,
    cleanCsvLineStart: 2,
    cleanCsvLineEnd: 3,
    rawCsvLineStart: 4,
    rawCsvLineEnd: 5,
    pdfUrl: `https://example.test/${String(termCode)}.pdf`,
    cleanCsvUrl: `https://example.test/${String(termCode)}.csv#L2-L3`,
    rawCsvUrl: `https://example.test/raw/${String(termCode)}.csv`,
  };
}

const sources = new Map(
  [fall2018, fall2024, spring2026].map((term) => [
    term.code,
    source(term.code),
  ]),
);

// The whole course has B's every term; the instructor gave A's in 2024 and
// 2026 and taught nothing in 2018.
const courseSeries: readonly GpaPoint[] = [
  { kind: "graded", term: fall2018, counts: allBs },
  { kind: "graded", term: fall2024, counts: allBs },
  { kind: "graded", term: spring2026, counts: allBs },
];
const instructorSeries: readonly GpaPoint[] = [
  { kind: "no-grades", term: fall2018 },
  { kind: "graded", term: fall2024, counts: allAs },
  { kind: "graded", term: spring2026, counts: allAs },
];

const cumulative = {
  label: "Cumulative",
  range: "Fall 2018 to Spring 2026",
  grades: { kind: "graded", counts: allBs },
  series: courseSeries,
} as const;

describe("courseSourcesBlocks", () => {
  it("explains the one course GPA without an anchor when nothing is filtered", () => {
    const blocks = courseSourcesBlocks({
      selection: undefined,
      cumulative,
      bounds: undefined,
      sources,
    });
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.anchorId).toBeUndefined();
    expect(blocks[0]?.scopeLabel).toBe("Cumulative");
    expect(blocks[0]?.citations.map((c) => c.termCode)).toEqual([
      1264, 1252, 1192,
    ]);
    expect(blocks[0]?.citations.map((c) => c.report?.gpa)).toEqual([
      "3.00",
      "3.00",
      "3.00",
    ]);
  });

  it("explains the instructor's GPA first and the whole course's second, each with its own terms and per-term GPA", () => {
    const blocks = courseSourcesBlocks({
      selection: {
        label: "DENISE RATTERMAN",
        range: "Fall 2024 to Spring 2026",
        grades: { kind: "graded", counts: allAs },
        series: instructorSeries,
        term: undefined,
      },
      cumulative,
      bounds: undefined,
      sources,
    });
    expect(blocks.map((b) => b.anchorId)).toEqual([
      sourcesAnchors.selection,
      sourcesAnchors.cumulative,
    ]);
    const [selection, course] = blocks;
    expect(selection?.scopeLabel).toBe("DENISE RATTERMAN");
    expect(selection?.grades).toEqual({ kind: "graded", counts: allAs });
    expect(selection?.citations.map((c) => c.termCode)).toEqual([1264, 1252]);
    expect(selection?.citations.map((c) => c.report?.gpa)).toEqual([
      "4.00",
      "4.00",
    ]);
    expect(course?.scopeLabel).toBe("Cumulative");
    expect(course?.citations.map((c) => c.termCode)).toEqual([
      1264, 1252, 1192,
    ]);
    expect(course?.citations.map((c) => c.report?.gpa)).toEqual([
      "3.00",
      "3.00",
      "3.00",
    ]);
  });

  it("keeps both blocks to the time range's terms", () => {
    const blocks = courseSourcesBlocks({
      selection: {
        label: "DENISE RATTERMAN",
        range: "Spring 2026",
        grades: { kind: "graded", counts: allAs },
        series: instructorSeries,
        term: undefined,
      },
      cumulative,
      bounds: { minCode: 1260, maxCode: 1264 },
      sources,
    });
    expect(blocks.map((b) => b.citations.map((c) => c.termCode))).toEqual([
      [1264],
      [1264],
    ]);
  });

  it("cites only the chosen term for a term filter", () => {
    const blocks = courseSourcesBlocks({
      selection: {
        label: "Fall 2024",
        range: "Fall 2024",
        grades: { kind: "graded", counts: allBs },
        series: courseSeries,
        term: fall2024,
      },
      cumulative,
      bounds: undefined,
      sources,
    });
    expect(blocks[0]?.citations.map((c) => c.termCode)).toEqual([1252]);
    expect(blocks[0]?.citations[0]?.report?.gpa).toBe("3.00");
    expect(blocks[1]?.citations.map((c) => c.termCode)).toEqual([
      1264, 1252, 1192,
    ]);
  });
});
