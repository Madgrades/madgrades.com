import { describe, expect, it } from "vitest";
import type { GpaPoint } from "../../../domain/course/course-view.ts";
import type { TermSource } from "../../../domain/course/term-source.ts";
import type { GradeCounts } from "../../../domain/grades/grades.ts";
import {
  courseFootnotes,
  courseSourcesBlocks,
  sourcesAnchors,
  sourcesFootnotes,
} from "./course-sources.ts";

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

  it("cites terms with only non-letter grades beside the GPA's terms", () => {
    const spring2009 = {
      code: 1094,
      season: "spring",
      year: 2009,
      label: "Spring 2009",
    } as const;
    const withNonLetter = new Map([
      ...sources,
      [spring2009.code, source(spring2009.code)],
    ]);
    const blocks = courseSourcesBlocks({
      selection: undefined,
      cumulative: { ...cumulative, nonLetterTerms: [spring2009, fall2024] },
      bounds: undefined,
      sources: withNonLetter,
    });
    const citations = blocks[0]?.citations ?? [];
    expect(citations.map((c) => c.termCode)).toEqual([1264, 1252, 1192, 1094]);
    const nonLetterRow = citations.find((c) => c.termCode === 1094);
    expect(nonLetterRow?.pdfHref).toContain("1094.pdf");
    expect(nonLetterRow?.csvHref).toContain("1094.csv");
    expect(nonLetterRow?.report?.gpa).toBeUndefined();
  });

  it("cites a course with only non-letter grades, which has no GPA", () => {
    const blocks = courseSourcesBlocks({
      selection: undefined,
      cumulative: {
        label: "Cumulative",
        range: undefined,
        grades: { kind: "none" },
        series: [],
        nonLetterTerms: [fall2018, spring2026],
      },
      bounds: { minCode: 1200, maxCode: 1264 },
      sources,
    });
    expect(blocks[0]?.grades).toEqual({ kind: "none" });
    expect(blocks[0]?.citations.map((c) => c.termCode)).toEqual([1264]);
  });
});

describe("courseFootnotes", () => {
  it("keeps † and ‡ without the trend's campus footnote", () => {
    expect(courseFootnotes({ comparing: true, campus: false })).toEqual({
      ...sourcesFootnotes,
      campus: undefined,
    });
  });

  it("gives the campus figure ‡ beside the course's †", () => {
    const marks = courseFootnotes({ comparing: false, campus: true });
    expect(marks.disclosure.mark).toBe("†");
    expect(marks.campus).toEqual({ href: "#sources-campus", mark: "‡" });
  });

  it("numbers three footnotes †1 to †3 with a filter", () => {
    const marks = courseFootnotes({ comparing: true, campus: true });
    expect(
      [marks.selection, marks.cumulative, marks.campus].map((f) => f?.mark),
    ).toEqual(["†1", "†2", "†3"]);
    const blocks = courseSourcesBlocks({
      selection: {
        label: "Fall 2024",
        range: undefined,
        grades: { kind: "graded", counts: allBs },
        series: courseSeries,
        term: fall2024,
      },
      cumulative,
      bounds: undefined,
      sources,
      footnotes: marks,
    });
    expect(blocks.map((b) => b.mark)).toEqual(["†1", "†2"]);
  });
});
