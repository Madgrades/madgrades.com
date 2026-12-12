import { describe, expect, it } from "vitest";
import {
  enrollmentByTerm,
  enrollmentFrom,
  enrollmentPoints,
  offeringStudents,
} from "./enrollment-history.ts";

const lec = (enrollment: number | undefined) => ({
  component: "LEC",
  enrollment,
});
const dis = (enrollment: number | undefined) => ({
  component: "DIS",
  enrollment,
});

describe("offeringStudents", () => {
  it("counts a student in a lecture and a discussion once", () => {
    expect(offeringStudents([lec(120), lec(80), dis(100), dis(98)])).toBe(200);
  });

  it("takes the component with the most students", () => {
    // Some lecture students skip an optional lab.
    expect(
      offeringStudents([lec(60), { component: "LAB", enrollment: 45 }]),
    ).toBe(60);
  });

  it("counts sections with a count when others have none", () => {
    expect(offeringStudents([lec(30), lec(undefined)])).toBe(30);
  });

  it("has no count when no section has one", () => {
    expect(offeringStudents([lec(undefined), dis(undefined)])).toBeUndefined();
    expect(offeringStudents([])).toBeUndefined();
  });

  it("keeps a real zero", () => {
    expect(offeringStudents([lec(0)])).toBe(0);
  });
});

describe("enrollmentByTerm", () => {
  it("lists fall and spring terms oldest first, with gaps", () => {
    const points = enrollmentByTerm([
      { termCode: 1262, sections: [lec(40)] },
      { termCode: 1252, sections: [lec(30)] },
      { termCode: 1246, sections: [lec(9)] },
      { termCode: 1244, sections: [lec(25)] },
    ]);
    expect(points.map((p) => [p.term.code, p.term.label, p.students])).toEqual([
      [1244, "Spring 2024", 25],
      [1252, "Fall 2024", 30],
      [1254, "Spring 2025", undefined],
      [1262, "Fall 2025", 40],
    ]);
  });

  it("tells a term the course wasn't offered from one with no count", () => {
    const points = enrollmentByTerm([
      { termCode: 1244, sections: [lec(25)] },
      { termCode: 1252, sections: [lec(undefined)] },
      { termCode: 1262, sections: [lec(40)] },
    ]);
    expect(
      points.map((p) =>
        p.students === undefined ? p.missing : String(p.students),
      ),
    ).toEqual(["25", "no-count", "not-offered", "40"]);
  });

  it("marks counts after the newest graded term as so far", () => {
    const points = enrollmentByTerm(
      [
        { termCode: 1264, sections: [lec(25)] },
        { termCode: 1272, sections: [lec(18)] },
      ],
      1264,
    );
    expect(
      points.map((p) => (p.students === undefined ? undefined : p.soFar)),
    ).toEqual([false, true]);
  });

  it("adds a term's offerings together", () => {
    const points = enrollmentByTerm([
      { termCode: 1252, sections: [lec(30)] },
      { termCode: 1252, sections: [lec(12), dis(12)] },
    ]);
    expect(points.map((p) => p.students)).toEqual([42]);
  });

  it("leaves out summer and offerings without counts", () => {
    expect(
      enrollmentByTerm([
        { termCode: 1256, sections: [lec(15)] },
        { termCode: 1252, sections: [lec(undefined)] },
      ]),
    ).toEqual([]);
  });

  it("is empty with no offerings", () => {
    expect(enrollmentByTerm([])).toEqual([]);
  });
});

describe("enrollmentPoints", () => {
  it("turns a subject's counts each term into fall and spring points", () => {
    // Fall 2024 counted, Spring 2025 offered without a count, Summer 2025
    // left out, Fall 2025 not offered, Spring 2026 in progress.
    const points = enrollmentPoints(
      [
        { termCode: 1252, students: 2864 },
        { termCode: 1254, students: undefined },
        { termCode: 1256, students: 300 },
        { termCode: 1264, students: 2806 },
      ],
      1262,
    );
    expect(
      points.map((point) => [
        point.term.code,
        point.students ?? ("missing" in point ? point.missing : undefined),
      ]),
    ).toEqual([
      [1252, 2864],
      [1254, "no-count"],
      [1262, "not-offered"],
      [1264, 2806],
    ]);
    expect(points.at(-1)).toMatchObject({ soFar: true });
  });

  it("has no points without a count", () => {
    expect(enrollmentPoints([{ termCode: 1252, students: undefined }])).toEqual(
      [],
    );
  });
});

describe("enrollmentFrom", () => {
  const points = enrollmentByTerm([
    { termCode: 1244, sections: [lec(25)] },
    { termCode: 1252, sections: [lec(undefined)] },
    { termCode: 1254, sections: [lec(30)] },
  ]);

  it("starts at the first count on or after the term", () => {
    expect(enrollmentFrom(points, 1246).map((p) => p.term.code)).toEqual([
      1254,
    ]);
    expect(enrollmentFrom(points, 1232)).toHaveLength(3);
    expect(enrollmentFrom(points, undefined)).toHaveLength(3);
    expect(enrollmentFrom(points, 1262)).toEqual([]);
  });
});
