import { describe, expect, it } from "vitest";
import {
  gradesFromCounts,
  noGrades,
  type GradeCounts,
} from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";
import type { CourseGrades, Instructor } from "./course.ts";
import { buildCourseView } from "./course-view.ts";

const counts = (a: number, f = 0): GradeCounts => ({
  A: a,
  AB: 0,
  B: 0,
  BC: 0,
  C: 0,
  D: 0,
  F: f,
});

const term = (code: number, label: string): Term => {
  const season =
    code % 10 === 2 ? "fall" : code % 10 === 4 ? "spring" : "summer";
  return { code, season, year: Number(label.split(" ")[1]), label };
};

const terms = new Map(
  [
    term(1052, "Fall 2004"),
    term(1072, "Fall 2006"),
    term(1074, "Spring 2007"),
    term(1076, "Summer 2007"),
    term(1082, "Fall 2007"),
    term(1272, "Fall 2026"),
  ].map((t) => [t.code, t]),
);

const instructors = new Map<string, Instructor>([
  [
    "i2",
    { id: "i2", name: "ZED", graded: 0, averageGraded: 0, gpa: undefined },
  ],
  [
    "i1",
    { id: "i1", name: "ANN", graded: 0, averageGraded: 0, gpa: undefined },
  ],
]);

// A course graded since before instructor data (Fall 2004, no instructors),
// taught by i1 and i2 later, offered in a summer without grades and in the
// current term before its grades are published.
const grades: CourseGrades = {
  total: gradesFromCounts(counts(40, 10)),
  offerings: [
    {
      termCode: 1052,
      grades: gradesFromCounts(counts(10)),
      sections: [
        {
          section: "001",
          instructorIds: [],
          grades: gradesFromCounts(counts(10)),
        },
      ],
    },
    {
      termCode: 1072,
      grades: gradesFromCounts(counts(20, 10)),
      sections: [
        {
          section: "001",
          instructorIds: ["i1"],
          grades: gradesFromCounts(counts(20)),
        },
        {
          section: "002",
          instructorIds: ["i2"],
          grades: gradesFromCounts(counts(0, 10)),
        },
      ],
    },
    {
      termCode: 1082,
      grades: gradesFromCounts(counts(10)),
      sections: [
        {
          section: "001",
          instructorIds: ["i2"],
          grades: gradesFromCounts(counts(10)),
        },
      ],
    },
  ],
  instructors: new Map([
    ["i1", gradesFromCounts(counts(20))],
    ["i2", gradesFromCounts(counts(10, 10))],
  ]),
};

const base = {
  grades,
  terms,
  instructors,
  offeredTermCodes: [1052, 1072, 1074, 1076, 1082, 1272],
  compare: (a: string, b: string) => a.localeCompare(b),
};

describe("buildCourseView", () => {
  it("shows the whole course with its range from before instructor data", () => {
    const view = buildCourseView({
      ...base,
      selection: { instructorId: undefined, termCode: undefined },
    });
    expect(view.grades).toEqual(grades.total);
    expect(view.range?.first.label).toBe("Fall 2004");
    expect(view.range?.last.label).toBe("Fall 2007");
    // ZED taught it last (Fall 2007), so ZED comes first.
    expect(view.instructorOptions.map((i) => i.name)).toEqual(["ZED", "ANN"]);
    expect(view.termOptions.map((t) => t.code)).toEqual([1082, 1072, 1052]);
  });

  it("marks offered fall and spring terms without grades as gaps, skips summers", () => {
    const view = buildCourseView({
      ...base,
      selection: { instructorId: undefined, termCode: undefined },
    });
    expect(view.gpaSeries.map((p) => [p.term.code, p.kind])).toEqual([
      [1052, "graded"],
      [1072, "graded"],
      [1074, "no-grades"],
      [1082, "graded"],
      [1272, "no-grades"],
    ]);
  });

  it("narrows to an instructor's sections and terms from Fall 2006", () => {
    const view = buildCourseView({
      ...base,
      selection: { instructorId: "i2", termCode: undefined },
    });
    expect(view.termOptions.map((t) => t.code)).toEqual([1082, 1072]);
    expect(view.grades).toEqual(grades.instructors.get("i2"));
    expect(view.gpaSeries.map((p) => p.term.code)).toEqual([1072, 1082]);
    // The course's own line still spans every term, as v1 drew it behind.
    expect(view.cumulative).toEqual(grades.total);
    expect(view.cumulativeGpaSeries.map((p) => p.term.code)).toEqual([
      1052, 1072, 1074, 1082, 1272,
    ]);
  });

  it("combines an instructor and a term", () => {
    const view = buildCourseView({
      ...base,
      selection: { instructorId: "i2", termCode: 1072 },
    });
    expect(view.grades).toEqual(gradesFromCounts(counts(0, 10)));
    expect(view.range?.first.code).toBe(1072);
  });

  it("offers only a chosen term's instructors, as v1 did", () => {
    const view = buildCourseView({
      ...base,
      selection: { instructorId: undefined, termCode: 1082 },
    });
    expect(view.instructorOptions.map((i) => i.id)).toEqual(["i2"]);
  });

  it("gives each instructor the first and last years they taught it", () => {
    const view = buildCourseView({
      ...base,
      selection: { instructorId: undefined, termCode: undefined },
    });
    expect(
      view.instructorOptions.map((i) => [
        i.name,
        i.years?.first,
        i.years?.last,
      ]),
    ).toEqual([
      ["ZED", 2006, 2007],
      ["ANN", 2006, 2006],
    ]);
  });

  it("puts each instructor's and term's GPA on its option", () => {
    const view = buildCourseView({
      ...base,
      selection: { instructorId: undefined, termCode: undefined },
    });
    expect(view.instructorOptions.map((i) => i.gpa)).toEqual([2, 4]);
    expect(view.termOptions[0]?.gpa).toBeTypeOf("number");
  });

  it("drops a term without grades from the selection, never charting zeros", () => {
    const view = buildCourseView({
      ...base,
      selection: { instructorId: undefined, termCode: 1076 },
    });
    expect(view.selection.termCode).toBeUndefined();
    expect(view.grades).toEqual(grades.total);
  });

  it("has no range or series for a course without grades", () => {
    const view = buildCourseView({
      ...base,
      grades: { total: noGrades, offerings: [], instructors: new Map() },
      selection: { instructorId: undefined, termCode: undefined },
    });
    expect(view.range).toBeUndefined();
    expect(view.gpaSeries).toEqual([]);
    expect(view.grades).toEqual(noGrades);
  });
});
