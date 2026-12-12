import { describe, expect, it } from "vitest";
import { termFromCode, type Term } from "../terms/term.ts";
import {
  enrollmentByTerm,
  enrollmentCitations,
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

describe("enrollmentCitations", () => {
  const term = (code: number): Term => {
    const found = termFromCode(code);
    if (found === undefined) {
      throw new Error(`no term ${String(code)}`);
    }
    return found;
  };

  it("cites each counted term's Instructional Report, newest first", () => {
    const citations = enrollmentCitations([
      { point: { term: term(1252), students: 400 }, label: "Fall 2024" },
      {
        point: { term: term(1254), students: undefined },
        label: "Spring 2025",
      },
      { point: { term: term(1262), students: 419 }, label: "Fall 2025" },
    ]);
    expect(citations.map((c) => c.termLabel)).toEqual([
      "Fall 2025",
      "Fall 2024",
    ]);
    expect(citations[0]).toMatchObject({
      termCode: 1262,
      pdfHref: "/sources/dir/1262.pdf",
      csvHref:
        "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/dir/1262.csv",
      report: { termLabel: "Fall 2025", pdfHref: "/sources/dir/1262.pdf" },
    });
    // No page yet: the API doesn't say where a course is in the report.
    expect(citations[0]?.pdfPages).toBeUndefined();
  });
});
