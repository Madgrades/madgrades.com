import { describe, expect, it, vi } from "vitest";
import type { CoursePage } from "../../api/server/madgrades-api.ts";
import { loadShortlistCourses } from "./load-shortlist.ts";

const samplePage: CoursePage = {
  course: {
    course: {
      id: "c1",
      code: "gxsj",
      number: "577",
      title: "Introduction to Algorithms",
      subjectCodes: ["266"],
      graded: 980,
      averageGraded: 163,
      gpa: 3.09,
    },
    view: {
      instructorOptions: [],
      termOptions: [],
      selection: { instructorId: undefined, termCode: undefined },
      latestSubjectCodes: ["266"],
      cumulative: {
        kind: "graded",
        counts: { A: 300, AB: 150, B: 250, BC: 120, C: 100, D: 40, F: 20 },
      },
      grades: {
        kind: "graded",
        counts: { A: 300, AB: 150, B: 250, BC: 120, C: 100, D: 40, F: 20 },
      },
      range: {
        first: { code: 1242, season: "fall", year: 2023, label: "Fall 2023" },
        last: {
          code: 1264,
          season: "spring",
          year: 2026,
          label: "Spring 2026",
        },
      },
      gpaSeries: [
        {
          kind: "graded",
          term: { code: 1242, season: "fall", year: 2023, label: "Fall 2023" },
          counts: { A: 100, AB: 50, B: 50, BC: 20, C: 10, D: 5, F: 5 },
        },
        {
          kind: "graded",
          term: {
            code: 1244,
            season: "spring",
            year: 2024,
            label: "Spring 2024",
          },
          counts: { A: 100, AB: 50, B: 50, BC: 20, C: 10, D: 5, F: 5 },
        },
        {
          kind: "graded",
          term: { code: 1252, season: "fall", year: 2024, label: "Fall 2024" },
          counts: { A: 100, AB: 50, B: 50, BC: 20, C: 10, D: 5, F: 5 },
        },
        {
          kind: "graded",
          term: {
            code: 1254,
            season: "spring",
            year: 2025,
            label: "Spring 2025",
          },
          counts: { A: 100, AB: 50, B: 50, BC: 20, C: 10, D: 5, F: 5 },
        },
        {
          kind: "graded",
          term: { code: 1262, season: "fall", year: 2025, label: "Fall 2025" },
          counts: { A: 100, AB: 50, B: 50, BC: 20, C: 10, D: 5, F: 5 },
        },
        {
          kind: "graded",
          term: {
            code: 1264,
            season: "spring",
            year: 2026,
            label: "Spring 2026",
          },
          counts: { A: 100, AB: 50, B: 50, BC: 20, C: 10, D: 5, F: 5 },
        },
      ],
      cumulativeGpaSeries: [],
    },
  },
  compared: undefined,
};

describe("loadShortlistCourses", () => {
  it("loads and shapes courses, ignoring missing codes and duplicates", async () => {
    const api = {
      subjects: vi.fn().mockResolvedValue(
        new Map([
          [
            "266",
            {
              code: "266",
              name: "Computer Sciences",
              abbreviation: "COMP SCI",
            },
          ],
        ]),
      ),
      coursePage: vi.fn((code: string) =>
        Promise.resolve(code === "gxsj" ? samplePage : undefined),
      ),
    };

    const courses = await loadShortlistCourses(api, [
      "gxsj",
      "missing",
      "gxsj",
    ]);
    expect(courses).toHaveLength(1);
    const first = courses[0];
    expect(first?.code).toBe("gxsj");
    expect(first?.listings).toEqual(["COMP SCI 577"]);
    expect(first?.offering).toBe("every-term");
    expect(first?.gradedPerYear).toBeGreaterThan(0);
    expect(first?.gpa).toBeDefined();
    expect(first?.gpaPlace).toBeTruthy();
    expect(first?.recentYears).toHaveLength(3);
    expect(first?.lastTaught).toBe("Spring 2026");
    expect(first?.level).toBe(500);
  });

  it("returns empty without calling the API for empty codes", async () => {
    const api = {
      subjects: vi.fn(),
      coursePage: vi.fn(),
    };
    expect(await loadShortlistCourses(api, [])).toEqual([]);
    expect(api.subjects).not.toHaveBeenCalled();
  });
});
