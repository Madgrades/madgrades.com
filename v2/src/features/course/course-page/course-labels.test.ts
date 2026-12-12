import { describe, expect, it } from "vitest";
import type { Subject } from "../../../domain/course/course.ts";
import type { Timeframe } from "../../../domain/terms/timeframe.ts";
import {
  baselineSeriesLabel,
  coursePageTitle,
  cumulativeTermRange,
  headingListings,
  scopeTitle,
  termRangeLabel,
} from "./course-labels.ts";

const subject = (code: string, abbreviation: string): [string, Subject] => [
  code,
  {
    code,
    abbreviation,
    name: abbreviation,
    graded: 0,
    averageGraded: 0,
    gpa: undefined,
  },
];
const subjects = new Map([
  subject("266", "COMP SCI"),
  subject("320", "E C E"),
  subject("600", "MATH"),
  subject("610", "STAT"),
  subject("700", "L I S"),
]);
const course = { number: "252", subjectCodes: ["266", "320", "600"] };

describe("headingListings", () => {
  it("puts the latest term's main listing first, then up to two others", () => {
    expect(headingListings(course, ["320", "266"], subjects)).toEqual({
      main: {
        label: "E C E 252",
        subject: "320",
        subjectHref: "/subjects/320/e-c-e",
      },
      also: [
        {
          label: "COMP SCI 252",
          subject: "266",
          subjectHref: "/subjects/266/comp-sci",
        },
      ],
      more: [],
    });
    expect(
      headingListings(course, ["600", "266", "320", "610", "700"], subjects),
    ).toEqual({
      main: {
        label: "MATH 252",
        subject: "600",
        subjectHref: "/subjects/600/math",
      },
      also: [
        {
          label: "COMP SCI 252",
          subject: "266",
          subjectHref: "/subjects/266/comp-sci",
        },
        {
          label: "E C E 252",
          subject: "320",
          subjectHref: "/subjects/320/e-c-e",
        },
      ],
      more: [
        {
          label: "STAT 252",
          subject: "610",
          subjectHref: "/subjects/610/stat",
        },
        {
          label: "L I S 252",
          subject: "700",
          subjectHref: "/subjects/700/l-i-s",
        },
      ],
    });
  });

  it("falls back to every subject without latest listings", () => {
    expect(headingListings(course, [], subjects).main).toEqual({
      label: "COMP SCI 252",
      subject: "266",
      subjectHref: "/subjects/266/comp-sci",
    });
  });
});

describe("coursePageTitle", () => {
  it("includes codes for 1 to 2 subjects and omits them for 3+ cross-listed subjects", () => {
    const one = headingListings(
      { number: "577", subjectCodes: ["266"] },
      ["266"],
      subjects,
    );
    expect(coursePageTitle("Introduction to Algorithms", one)).toBe(
      "Introduction to Algorithms (COMP SCI 577)",
    );

    const two = headingListings(course, ["266", "320"], subjects);
    expect(coursePageTitle("Introduction to Computer Engineering", two)).toBe(
      "Introduction to Computer Engineering (COMP SCI 252, E C E 252)",
    );

    const three = headingListings(course, ["266", "320", "600"], subjects);
    expect(coursePageTitle("Special Topics", three)).toBe("Special Topics");

    const none = headingListings(
      { number: "999", subjectCodes: [] },
      [],
      subjects,
    );
    expect(coursePageTitle("Independent Study", none)).toBe(
      "Independent Study",
    );
  });
});

describe("cumulativeTermRange", () => {
  const fall1996 = {
    code: 1972,
    season: "fall",
    year: 1996,
    label: "Fall 1996",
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
  const counts = { A: 5, AB: 2, B: 2, BC: 1, C: 0, D: 0, F: 0 };

  it("keeps the full all-time graded span when a semester filter narrows view.range", () => {
    const range = cumulativeTermRange({
      range: { first: fall2024, last: fall2024 },
      gpaSeries: [
        { kind: "graded", term: { ...fall1996, code: 1072 }, counts },
        { kind: "graded", term: fall2024, counts },
        { kind: "no-grades", term: { ...spring2026, code: 1266 } },
        { kind: "graded", term: spring2026, counts },
      ],
      cumulativeGpaSeries: [
        { kind: "graded", term: { ...fall1996, code: 1072 }, counts },
        { kind: "graded", term: fall2024, counts },
        { kind: "no-grades", term: { ...spring2026, code: 1266 } },
        { kind: "graded", term: spring2026, counts },
      ],
    });
    expect(termRangeLabel(range)).toBe("Fall 1996 to Spring 2026");
  });

  it("uses cumulativeGpaSeries over instructor-filtered gpaSeries", () => {
    const range = cumulativeTermRange({
      range: { first: fall2024, last: fall2024 },
      gpaSeries: [{ kind: "graded", term: fall2024, counts }],
      cumulativeGpaSeries: [
        { kind: "graded", term: { ...fall1996, code: 1072 }, counts },
        { kind: "graded", term: spring2026, counts },
      ],
    });
    expect(termRangeLabel(range)).toBe("Fall 1996 to Spring 2026");
  });

  it("formats a single graded term without 'to' and returns undefined when ungraded", () => {
    const single = cumulativeTermRange({
      range: { first: fall2024, last: fall2024 },
      gpaSeries: [{ kind: "graded", term: fall2024, counts }],
      cumulativeGpaSeries: [{ kind: "graded", term: fall2024, counts }],
    });
    expect(termRangeLabel(single)).toBe("Fall 2024");

    const empty = cumulativeTermRange({
      range: undefined,
      gpaSeries: [],
      cumulativeGpaSeries: [],
    });
    expect(termRangeLabel(empty)).toBeUndefined();
  });
});

describe("scopeTitle", () => {
  const options = {
    instructorOptions: [
      { id: "001", name: "Chelsea Andrews", gpa: 3.2, years: undefined },
    ],
    termOptions: [
      {
        code: 1262,
        season: "fall",
        year: 2025,
        label: "Fall 2025",
        gpa: 3.1,
      },
    ],
  } as const;
  const all = { kind: "preset", preset: "all" } as const;
  const title = (
    instructorId: string | undefined,
    termCode: number | undefined,
    timeframe: Timeframe = all,
  ): string =>
    scopeTitle(
      { ...options, selection: { instructorId, termCode } },
      timeframe,
    );

  it("names the semesters and instructors in every filter state", () => {
    expect(title(undefined, undefined)).toBe("All semesters, all instructors");
    expect(title(undefined, 1262)).toBe("Fall 2025, all instructors");
    expect(title("001", undefined)).toBe("All semesters, Chelsea Andrews");
    expect(title("001", 1262)).toBe("Fall 2025, Chelsea Andrews");
  });

  it("names a narrowed timeframe in place of all semesters", () => {
    const fiveYears = { kind: "preset", preset: "5y" } as const;
    const custom = { kind: "custom", fromCode: 1212, toCode: 1244 } as const;
    expect(title(undefined, undefined, fiveYears)).toBe(
      "Last 5 yrs, all instructors",
    );
    expect(title("001", undefined, fiveYears)).toBe(
      "Last 5 yrs, Chelsea Andrews",
    );
    expect(title(undefined, undefined, custom)).toBe(
      "Custom range, all instructors",
    );
    expect(title("001", undefined, custom)).toBe(
      "Custom range, Chelsea Andrews",
    );
    // A picked semester is narrower than the timeframe, so it wins.
    expect(title(undefined, 1262, fiveYears)).toBe(
      "Fall 2025, all instructors",
    );
  });
});

describe("baselineSeriesLabel", () => {
  const all = { kind: "preset", preset: "all" } as const;
  const fiveYears = { kind: "preset", preset: "5y" } as const;
  const tenYears = { kind: "preset", preset: "10y" } as const;
  const custom = { kind: "custom", fromCode: 1212, toCode: 1244 } as const;
  const semester = { instructorId: undefined, termCode: 1262 };
  const instructor = { instructorId: "001", termCode: undefined };
  const both = { instructorId: "001", termCode: 1262 };

  it("names what the selection narrows", () => {
    expect(baselineSeriesLabel(semester, all)).toBe("All semesters");
    expect(baselineSeriesLabel(instructor, all)).toBe("All instructors");
    expect(baselineSeriesLabel(both, all)).toBe(
      "All semesters, all instructors",
    );
  });

  it("names the chosen timeframe in place of all semesters", () => {
    expect(baselineSeriesLabel(semester, tenYears)).toBe("Last 10 yrs");
    expect(baselineSeriesLabel(semester, custom)).toBe("Custom range");
    expect(baselineSeriesLabel(instructor, tenYears)).toBe("All instructors");
    expect(baselineSeriesLabel(instructor, custom)).toBe("All instructors");
    expect(baselineSeriesLabel(semester, fiveYears)).toBe("Last 5 yrs");
    expect(baselineSeriesLabel(both, fiveYears)).toBe(
      "Last 5 yrs, all instructors",
    );
    expect(baselineSeriesLabel(both, tenYears)).toBe(
      "Last 10 yrs, all instructors",
    );
    expect(baselineSeriesLabel(both, custom)).toBe(
      "Custom range, all instructors",
    );
  });
});
