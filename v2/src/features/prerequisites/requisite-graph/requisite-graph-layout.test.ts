import { describe, expect, it } from "vitest";
import { Coverage, course, view } from "../prerequisites-view.fixtures.ts";
import {
  columnLimit,
  nodeHeight,
  nodeWidth,
  requisiteGraphLayout,
  titleLines,
} from "./requisite-graph-layout.ts";

describe("titleLines", () => {
  it("keeps a short title on one line", () => {
    expect(titleLines("Programming II")).toEqual(["Programming II"]);
  });

  it("breaks a long title at a word, never cutting it", () => {
    const title = "Linear Algebra and Differential Equations";
    const lines = titleLines(title);
    expect(lines).toHaveLength(2);
    expect(lines.join(" ")).toBe(title);
    expect(lines[0]?.length ?? 0).toBeLessThanOrEqual(27);
  });
});

describe("nodeHeight", () => {
  it("fits a box to its lines, with no empty space under them", () => {
    expect(nodeHeight("3 courses")).toBe(44);
    expect(nodeHeight("Linear Algebra and Differential Equations")).toBe(57);
    expect(nodeHeight("")).toBe(28);
  });
});

const links = {
  course: (code: string) => `/courses/${code}`,
  subject: () => "#required-for",
  subjectDetail: (count: number) =>
    count === 1 ? "1 course" : `${String(count)} courses`,
};
const later = (subjects: readonly string[]) => ({
  total: subjects.length,
  groups: subjects.map((subject) => ({ subject, courses: [subject] })),
});

describe("requisiteGraphLayout", () => {
  it("starts at the left edge when a course has no requisites", () => {
    const layout = requisiteGraphLayout(
      view(Coverage.FULL, "Placement into MATH 96", undefined),
      new Map(),
      later(["MATH", "COMP SCI"]),
      { label: "PSYCH 403", href: "/courses/nzbq" },
      links,
    );
    expect(layout.columns.map((column) => column.kind)).toEqual([
      "course",
      "requiredFor",
    ]);
    expect(layout.columns.map((column) => column.x)).toEqual([0, 240]);
    expect(layout.width).toBe(nodeWidth * 2 + 64);
    // Boxes as tall as their lines, and no room for a "+N more" line.
    const subjects = layout.nodes.filter((node) => node.x === 240);
    expect(subjects.map((node) => node.height)).toEqual([44, 44]);
    expect(layout.height).toBe(44 + 10 + 44);
    expect(layout.hidden).toEqual([]);
    // The course joins each subject.
    expect(layout.edges).toHaveLength(2);
  });

  it("joins a requisite to the course and counts subjects past the limit", () => {
    const subjects = Array.from(
      { length: columnLimit + 1 },
      (_, index) => `S${String(index)}`,
    );
    const layout = requisiteGraphLayout(
      view(Coverage.FULL, "PSYCH 202", course("PSYCH 202")),
      new Map(),
      later(subjects),
      { label: "PSYCH 403", href: "/courses/nzbq" },
      links,
    );
    expect(layout.columns.map((column) => column.kind)).toEqual([
      "requisites",
      "course",
      "requiredFor",
    ]);
    expect(layout.hidden).toEqual([{ x: 480, count: 1 }]);
    expect(layout.height).toBe(columnLimit * (44 + 10) - 10 + 24);
    expect(layout.edges).toHaveLength(1 + columnLimit);
  });
});
