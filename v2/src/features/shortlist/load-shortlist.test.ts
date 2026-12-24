import { describe, expect, it, vi } from "vitest";
import type { CoursePage } from "../../api/server/madgrades-api.ts";
import { termFromCode } from "../../domain/terms/term.ts";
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
      hasPrerequisitesPage: false,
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

/** The terms the course data covers; it has no summers. */
const terms = vi.fn(() =>
  Promise.resolve(
    new Map(
      [1242, 1244, 1252, 1254, 1262, 1264, 1272].flatMap((code) => {
        const term = termFromCode(code);
        return term === undefined ? [] : [[code, term] as const];
      }),
    ),
  ),
);

describe("loadShortlistCourses", () => {
  it("loads and shapes courses, ignoring missing codes and duplicates", async () => {
    const api = {
      terms,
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

  it("averages the three newest graded years while a term has no grades yet", async () => {
    const fall = termFromCode(1272);
    if (fall === undefined) throw new Error("1272 is a term code");
    const view = samplePage.course.view;
    const inProgress: CoursePage = {
      ...samplePage,
      course: {
        ...samplePage.course,
        view: {
          ...view,
          gpaSeries: [...view.gpaSeries, { kind: "no-grades", term: fall }],
        },
      },
    };
    const load = async (page: CoursePage) => {
      const [course] = await loadShortlistCourses(
        {
          subjects: () => Promise.resolve(new Map()),
          terms,
          coursePage: () => Promise.resolve(page),
        },
        ["gxsj"],
      );
      return course;
    };
    // Six graded terms of 240 students over three years.
    expect((await load(samplePage))?.gradedPerYear).toBe(480);
    expect((await load(inProgress))?.gradedPerYear).toBe(480);
  });

  it("marks terms the course data lacks as missing, not as not offered", async () => {
    const [course] = await loadShortlistCourses(
      {
        subjects: () => Promise.resolve(new Map()),
        terms,
        coursePage: () => Promise.resolve(samplePage),
      },
      ["gxsj"],
    );
    expect(course?.recentYears[1]).toEqual({
      year: 2025,
      spring: { status: "offered" },
      summer: { status: "missing", label: "Summer 2025: no data" },
      fall: { status: "offered" },
    });
    expect(course?.recentYears[0]?.fall).toEqual({ status: "not-offered" });
  });

  describe("with the catalog-tags flag", () => {
    const taggedDesignations = {
      designations: [
        {
          category: "Core GenEd",
          value: "Quantitative Reasoning Part B",
          someSections: false,
          slug: undefined,
        },
        {
          category: "Breadth",
          value: "Natural Science",
          someSections: false,
          slug: "breadth/natural-science",
        },
        {
          category: "Level",
          value: "Advanced",
          someSections: false,
          slug: "level/advanced",
        },
        {
          category: "L&S Credit",
          value: "Counts as Liberal Arts and Science credit in L&S",
          someSections: false,
          slug: undefined,
        },
      ],
      catalogCode: "COMP SCI 577",
      academicYear: "2026-27",
      archiveUrl: "https://example.org/courses.pdf",
      page: 1,
    };
    const tagged: CoursePage = {
      ...samplePage,
      course: {
        ...samplePage.course,
        view: {
          ...samplePage.course.view,
          designations: taggedDesignations,
        },
      },
    };
    const api = {
      terms,
      subjects: vi.fn().mockResolvedValue(new Map()),
      coursePage: vi.fn(() => Promise.resolve(tagged)),
    };

    it("adds the Gen Ed and breadth labels, linked, and the Level", async () => {
      const [course] = await loadShortlistCourses(api, ["gxsj"], {
        catalogTags: true,
      });
      expect(course?.genEd).toEqual([
        {
          label: "Core GenEd",
          value: "Quantitative Reasoning Part B",
          href: undefined,
        },
        {
          label: "Breadth",
          value: "Natural Science",
          href: "/search?designation=breadth%2Fnatural-science",
        },
      ]);
      expect(course?.catalogLevel).toBe("Advanced");
      expect(course?.catalogSource).toEqual({
        label: "UW-Madison's 2026\u2060–\u206027 course catalog, page 1",
        href: "https://example.org/courses.pdf",
      });
    });

    it("leaves them out with the flag off", async () => {
      const [course] = await loadShortlistCourses(api, ["gxsj"]);
      expect(course).not.toHaveProperty("genEd");
      expect(course).not.toHaveProperty("catalogLevel");
      expect(course).not.toHaveProperty("catalogSource");
    });

    it("omits catalogSource when designations have no Gen Ed or Level", async () => {
      const noShownTags: CoursePage = {
        ...tagged,
        course: {
          ...tagged.course,
          view: {
            ...tagged.course.view,
            designations: {
              ...taggedDesignations,
              designations: [
                {
                  category: "L&S Credit",
                  value: "Counts as Liberal Arts and Science credit in L&S",
                  someSections: false,
                  slug: undefined,
                },
              ],
            },
          },
        },
      };
      const noTagsApi = {
        terms,
        subjects: vi.fn().mockResolvedValue(new Map()),
        coursePage: vi.fn(() => Promise.resolve(noShownTags)),
      };
      const [course] = await loadShortlistCourses(noTagsApi, ["gxsj"], {
        catalogTags: true,
      });
      expect(course).not.toHaveProperty("catalogSource");
    });
  });

  it("returns empty without calling the API for empty codes", async () => {
    const api = {
      terms,
      subjects: vi.fn(),
      coursePage: vi.fn(),
    };
    expect(await loadShortlistCourses(api, [])).toEqual([]);
    expect(api.subjects).not.toHaveBeenCalled();
  });

  it("scopes grades and span to the active timeframe and falls back with a notice for retired courses", async () => {
    const retiredPage: CoursePage = {
      course: {
        ...samplePage.course,
        course: { ...samplePage.course.course, id: "c2", code: "yvcq" },
        view: {
          ...samplePage.course.view,
          range: {
            first: {
              code: 1182,
              season: "fall",
              year: 2017,
              label: "Fall 2017",
            },
            last: {
              code: 1182,
              season: "fall",
              year: 2017,
              label: "Fall 2017",
            },
          },
          gpaSeries: [
            {
              kind: "graded",
              term: {
                code: 1182,
                season: "fall",
                year: 2017,
                label: "Fall 2017",
              },
              counts: { A: 10, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0 },
            },
          ],
          cumulative: {
            kind: "graded",
            counts: { A: 10, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0 },
          },
        },
      },
      compared: undefined,
    };
    const api = {
      terms,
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
        Promise.resolve(
          code === "gxsj"
            ? samplePage
            : code === "yvcq"
              ? retiredPage
              : undefined,
        ),
      ),
    };

    const courses = await loadShortlistCourses(api, ["gxsj", "yvcq"], {
      currentYear: 2026,
      timeframe: { kind: "preset", preset: "5y" },
      anchorTermCode: 1264,
    });
    expect(courses).toHaveLength(2);
    expect(courses[0]?.range).toBe("Fall 2023 to Spring 2026");
    expect(courses[0]?.timeframeFallback).toBeUndefined();
    expect(courses[1]?.range).toBe("Fall 2017");
    expect(courses[1]?.timeframeFallback).toBe(
      "Last taught Fall 2017, so this shows all years.",
    );
  });
});
