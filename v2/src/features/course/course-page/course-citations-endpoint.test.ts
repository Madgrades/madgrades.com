import { describe, expect, it, vi } from "vitest";
import type { VisitorApi } from "../../../api/server/madgrades-api.ts";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import {
  noStoreCacheControl,
  sharedPageCacheControl,
} from "../../../site/cache-control.ts";
import { courseCitationsResponse } from "./course-citations-endpoint.ts";

const counts = { A: 12, AB: 8, B: 5, BC: 2, C: 1, D: 0, F: 1 };
const graded = gradesFromCounts(counts);
const spring2026 = {
  code: 1264,
  season: "spring" as const,
  year: 2026,
  label: "Spring 2026",
};
const termSource = {
  termCode: 1264,
  pdfPageStart: 110,
  pdfPageEnd: 110,
  cleanCsvLineStart: 421,
  cleanCsvLineEnd: 421,
  rawCsvLineStart: 812,
  rawCsvLineEnd: 812,
  pdfUrl:
    "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1264-grades.pdf#page=110",
  cleanCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv#L421",
  rawCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1264-PDGR.csv#L812",
};
const enrollmentSource = {
  termCode: 1264,
  pdfPageStart: 391,
  pdfPageEnd: 392,
  pdfUrl:
    "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/dir/1264-dir.pdf#page=391",
};

function fakeApi(): VisitorApi {
  return {
    terms: vi.fn(() => Promise.resolve(new Map())),
    subjects: vi.fn(() => Promise.resolve(new Map())),
    listCourses: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
    courseGrades: vi.fn(() => Promise.resolve(undefined)),
    courseEnrollment: vi.fn(() =>
      Promise.resolve([
        {
          termCode: 1264,
          sections: [{ section: "001", component: "LEC", enrollment: 420 }],
        },
      ]),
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
                  graded: 29,
                  averageGraded: 29,
                  gpa: 3.38,
                },
                view: {
                  instructorOptions: [],
                  termOptions: [{ ...spring2026, gpa: 3.38 }],
                  selection: { instructorId: undefined, termCode: undefined },
                  latestSubjectCodes: ["266"],
                  hasPrerequisitesPage: false,
                  cumulative: graded,
                  grades: graded,
                  range: { first: spring2026, last: spring2026 },
                  gpaSeries: [{ kind: "graded", term: spring2026, counts }],
                  cumulativeGpaSeries: [
                    { kind: "graded", term: spring2026, counts },
                  ],
                  termSources: [termSource],
                  enrollmentSources: [enrollmentSource],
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

describe("courseCitationsResponse", () => {
  it("renders per-term GPA citations with anchor ids and inline MathML", async () => {
    const response = await withLocale("en", () =>
      courseCitationsResponse(
        fakeApi(),
        "gxsj",
        new URLSearchParams({ kind: "gpa" }),
        defaultLocals,
      ),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe(sharedPageCacheControl);
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    const body = (await response.json()) as { html: string };
    expect(body.html).toContain('id="gpa-term-1264"');
    expect(body.html).toContain('<math class="math math-inline"');
    expect(body.html).toContain('<mn class="math-result">3.38</mn>');
    expect(body.html).toContain("/sources/pdf/1264.pdf#page=110");
  });

  it("renders grade, enrollment, and sources citation lists", async () => {
    const grades = await withLocale("en", () =>
      courseCitationsResponse(
        fakeApi(),
        "gxsj",
        new URLSearchParams({ kind: "grades" }),
        defaultLocals,
      ),
    );
    const gradesBody = (await grades.json()) as { html: string };
    expect(gradesBody.html).toContain("Spring 2026");
    expect(gradesBody.html).not.toContain("<math");

    const enrollment = await withLocale("en", () =>
      courseCitationsResponse(
        fakeApi(),
        "gxsj",
        new URLSearchParams({ kind: "enrollment" }),
        defaultLocals,
      ),
    );
    const enrollmentBody = (await enrollment.json()) as { html: string };
    expect(enrollmentBody.html).toContain('id="enrollment-term-1264"');
    expect(enrollmentBody.html).toContain("/sources/dir/1264.pdf#page=391");

    const sources = await withLocale("en", () =>
      courseCitationsResponse(
        fakeApi(),
        "gxsj",
        new URLSearchParams({ kind: "sources", block: "0" }),
        defaultLocals,
      ),
    );
    const sourcesBody = (await sources.json()) as { html: string };
    expect(sourcesBody.html).toContain("Grade Report p. 110");
  });

  it("returns 404 for invalid kind or out-of-range block and no-store when flagged", async () => {
    expect(
      (
        await courseCitationsResponse(
          fakeApi(),
          "gxsj",
          new URLSearchParams({ kind: "bogus" }),
          defaultLocals,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await courseCitationsResponse(
          fakeApi(),
          "gxsj",
          new URLSearchParams({ kind: "sources", block: "9" }),
          defaultLocals,
        )
      ).status,
    ).toBe(404);
    const flagged = await withLocale("en", () =>
      courseCitationsResponse(
        fakeApi(),
        "gxsj",
        new URLSearchParams({ kind: "gpa" }),
        {
          ...defaultLocals,
          flags: { optedIn: ["catalog-tags"] },
        },
      ),
    );
    expect(flagged.headers.get("cache-control")).toBe(noStoreCacheControl);
  });
});
