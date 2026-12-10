import type { Term } from "../terms/term.ts";
import { noGrades } from "../grades/grades.ts";
import type { SubjectCourseRow } from "./subject-view.ts";
import {
  availableLevels,
  filterByLevels,
  filterOfferedInTerm,
  filterUsuallySeason,
  groupCoursesByLevel,
  isLevelBucket,
  latestOfferedTerm,
  levelBucketOf,
  nextRegularSeason,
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

describe("isLevelBucket, availableLevels and filterByLevels", () => {
  it("validates level bucket names", () => {
    expect(isLevelBucket("under-100")).toBe(true);
    expect(isLevelBucket("200")).toBe(true);
    expect(isLevelBucket("600+")).toBe(true);
    expect(isLevelBucket("700")).toBe(false);
    expect(isLevelBucket("")).toBe(false);
  });

  it("lists distinct levels in bulletin order", () => {
    const rows = [
      row("577", "Algorithms"),
      row("200", "Programming I"),
      row("540", "Artificial Intelligence"),
      row("799", "Research"),
    ];
    expect(availableLevels(rows)).toEqual(["200", "500", "600+"]);
  });

  it("filters rows to any selected level and returns all rows when empty", () => {
    const rows = [
      row("200", "Programming I"),
      row("300", "Programming II"),
      row("577", "Algorithms"),
      row("799", "Research"),
    ];
    expect(filterByLevels(rows, [])).toEqual(rows);
    expect(
      filterByLevels(rows, ["200", "500"]).map((r) => r.course.number),
    ).toEqual(["200", "577"]);
    expect(
      filterByLevels(rows, ["600+"]).map((r) => r.course.number),
    ).toEqual(["799"]);
  });
});

describe("nextRegularSeason and filterUsuallySeason", () => {
  it("alternates Fall -> spring and Spring/Summer -> fall", () => {
    expect(nextRegularSeason(undefined)).toBeUndefined();
    expect(nextRegularSeason(fall25)).toBe("spring");
    expect(nextRegularSeason(spring26)).toBe("fall");
    expect(
      nextRegularSeason({
        code: 1266,
        season: "summer",
        year: 2026,
        label: "Summer 2026",
      }),
    ).toBe("fall");
  });

  it("matches courses offered in that season or Fall & Spring", () => {
    const f24: Term = { code: 1252, season: "fall", year: 2024, label: "Fall 2024" };
    const s25: Term = { code: 1254, season: "spring", year: 2025, label: "Spring 2025" };
    const make = (num: string, recentTerms: readonly Term[]): SubjectCourseRow => ({
      course: { code: num, number: num, title: `Course ${num}`, subjects: ["266"] },
      codes: [`COMP SCI ${num}`],
      cues: {
        grades: { kind: "none" },
        lastTerm: recentTerms[0],
        recentTerms,
        gradedPerYear: 100,
      },
    });
    const rows = [
      make("200", [fall25, f24, spring26, s25]), // every-term
      make("300", [spring26, s25]), // spring only
      make("400", [fall25, f24]), // fall only
      make("500", [fall25]), // occasionally
    ];
    expect(
      filterUsuallySeason(rows, "spring").map((r) => r.course.number),
    ).toEqual(["200", "300"]);
    expect(
      filterUsuallySeason(rows, "fall").map((r) => r.course.number),
    ).toEqual(["200", "400"]);
  });
});
