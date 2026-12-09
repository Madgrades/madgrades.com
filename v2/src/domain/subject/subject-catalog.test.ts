import type { Term } from "../terms/term.ts";
import { noGrades } from "../grades/grades.ts";
import type { SubjectCourseRow } from "./subject-view.ts";
import {
  filterOfferedInTerm,
  groupCoursesByLevel,
  latestOfferedTerm,
  levelBucketOf,
} from "./subject-catalog.ts";

const fall25: Term = {
  code: 1262,
  season: "fall",
  year: 2025,
  label: "Fall 2025",
};
const spring26: Term = {
  code: 1264,
  season: "spring",
  year: 2026,
  label: "Spring 2026",
};

function row(number: string, title: string, lastTerm?: Term): SubjectCourseRow {
  return {
    course: {
      id: `c-${number}`,
      code: `code-${number}`,
      number,
      subjectCodes: ["266"],
      title,
      graded: 100,
      averageGraded: 50,
      gpa: 3.2,
    },
    codes: [`COMP SCI ${number}`],
    cues:
      lastTerm === undefined
        ? undefined
        : {
            grades: noGrades,
            lastTerm,
            recentTerms: [lastTerm],
            gradedPerYear: 100,
          },
  };
}

describe("levelBucketOf", () => {
  it("buckets course numbers into bulletin levels", () => {
    expect(levelBucketOf("41")).toBe("under-100");
    expect(levelBucketOf("100")).toBe("100");
    expect(levelBucketOf("199")).toBe("100");
    expect(levelBucketOf("200")).toBe("200");
    expect(levelBucketOf("300")).toBe("300");
    expect(levelBucketOf("400")).toBe("400");
    expect(levelBucketOf("577")).toBe("500");
    expect(levelBucketOf("640")).toBe("600+");
    expect(levelBucketOf("990")).toBe("600+");
  });
});

describe("groupCoursesByLevel", () => {
  it("groups by level in order and sorts by course number ascending", () => {
    const groups = groupCoursesByLevel([
      row("577", "Algorithms"),
      row("200", "Programming I"),
      row("540", "Artificial Intelligence"),
      row("799", "Research"),
      row("640", "Computer Networks"),
      row("41", "Workshop"),
    ]);

    expect(groups.map((g) => g.bucket)).toEqual([
      "under-100",
      "200",
      "500",
      "600+",
    ]);
    expect(groups[2]?.courses.map((c) => c.course.number)).toEqual([
      "540",
      "577",
    ]);
    expect(groups[3]?.courses.map((c) => c.course.number)).toEqual([
      "640",
      "799",
    ]);
  });
});

describe("latestOfferedTerm and filterOfferedInTerm", () => {
  it("returns undefined when rows lack offering cues", () => {
    expect(latestOfferedTerm([row("200", "Programming I")])).toBeUndefined();
  });

  it("finds the newest term and filters to courses offered in it", () => {
    const rows = [
      row("200", "Programming I", fall25),
      row("300", "Programming II", spring26),
      row("400", "Programming III"),
    ];
    const latest = latestOfferedTerm(rows);
    expect(latest).toEqual(spring26);
    expect(
      filterOfferedInTerm(rows, spring26.code).map((r) => r.course.number),
    ).toEqual(["300"]);
  });
});
