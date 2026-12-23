import { describe, expect, it, vi } from "vitest";
import type { VisitorApi } from "../../../api/server/madgrades-api.ts";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import {
  noStoreCacheControl,
  sharedPageCacheControl,
} from "../../../site/cache-control.ts";
import { courseInstructorsResponse } from "./course-instructors-endpoint.ts";

const sampleCounts = { A: 40, AB: 20, B: 10, BC: 5, C: 5, D: 0, F: 0 };
const sampleGrades = gradesFromCounts(sampleCounts);

function fakeApi(): VisitorApi {
  const instructors = Array.from({ length: 8 }, (_, index) => ({
    id: `00${String(index + 1)}`,
    name: `Instructor ${String(index + 1)}`,
    gpa: 3.5,
    years: { first: 2020, last: 2025 },
  }));
  return {
    terms: vi.fn(() => Promise.resolve(new Map())),
    subjects: vi.fn(() => Promise.resolve(new Map())),
    listCourses: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
    courseGrades: vi.fn(() =>
      Promise.resolve({
        total: sampleGrades,
        offerings: [],
        instructors: new Map(instructors.map((i) => [i.id, sampleGrades])),
      }),
    ),
    coursePage: vi.fn((code: string) =>
      Promise.resolve(
        code === "gxsj"
          ? {
              course: {
                course: {
                  id: "c1",
                  code: "gxsj",
                  number: "577",
                  title: "Introduction to Algorithms",
                  subjectCodes: ["266"],
                  graded: 80,
                  averageGraded: 80,
                  gpa: 3.5,
                },
                view: {
                  instructorOptions: instructors,
                  termOptions: [],
                  selection: { instructorId: undefined, termCode: undefined },
                  latestSubjectCodes: ["266"],
                  hasPrerequisitesPage: false,
                  cumulative: sampleGrades,
                  grades: sampleGrades,
                  range: undefined,
                  gpaSeries: [],
                  cumulativeGpaSeries: [],
                },
              },
              compared: undefined,
            }
          : undefined,
      ),
    ),
  } as unknown as VisitorApi;
}

const defaultLocals = {
  timeframePreset: "all" as const,
  flags: { optedIn: [] as readonly string[] },
};

describe("courseInstructorsResponse", () => {
  it("returns remaining instructor tiles past offset as cacheable JSON with noindex", async () => {
    const response = await withLocale("en", () =>
      courseInstructorsResponse(
        fakeApi(),
        "gxsj",
        new URLSearchParams({ offset: "6" }),
        defaultLocals,
      ),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.get("cache-control")).toBe(sharedPageCacheControl);
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    const body = (await response.json()) as { html: string };
    expect(body.html).not.toContain("Instructor 6");
    expect(body.html).toContain("Instructor 7");
    expect(body.html).toContain("Instructor 8");
    expect(body.html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?instructorId=007"',
    );
  });

  it("sets private no-store for non-English locales and returns 404 for invalid requests", async () => {
    const zh = await withLocale("zh-CN", () =>
      courseInstructorsResponse(
        fakeApi(),
        "gxsj",
        new URLSearchParams({ offset: "6" }),
        defaultLocals,
      ),
    );
    expect(zh.headers.get("cache-control")).toBe(noStoreCacheControl);

    expect(
      (
        await courseInstructorsResponse(
          fakeApi(),
          "gxsj",
          new URLSearchParams({ offset: "-1" }),
          defaultLocals,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await courseInstructorsResponse(
          fakeApi(),
          "zzzz",
          new URLSearchParams({ offset: "6" }),
          defaultLocals,
        )
      ).status,
    ).toBe(404);
  });
});
