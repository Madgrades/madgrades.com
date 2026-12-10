import { describe, expect, it, vi } from "vitest";
import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Subject } from "../../domain/course/course.ts";
import { gradesFromCounts } from "../../domain/grades/grades.ts";
import {
  courseOgResponse,
  shortlistOgResponse,
  subjectOgResponse,
} from "./og-endpoints.ts";

const sampleGrades = gradesFromCounts({
  A: 500,
  AB: 250,
  B: 150,
  BC: 50,
  C: 30,
  D: 10,
  F: 10,
});

const compSci: Subject = {
  code: "266",
  abbreviation: "COMP SCI",
  name: "Computer Sciences",
  graded: 1000,
  averageGraded: 100,
  gpa: 3.4,
};

function fakeApi(): VisitorApi {
  return {
    coursePage: vi.fn((code: string) =>
      Promise.resolve(
        code === "gxsj"
          ? {
              course: {
                course: {
                  code: "gxsj",
                  number: "577",
                  title: "Introduction to Algorithms",
                  subjectCodes: ["266"],
                  graded: 1000,
                  averageGraded: 100,
                  gpa: 3.4,
                },
                view: {
                  instructorOptions: [],
                  termOptions: [],
                  selection: { instructorId: undefined, termCode: undefined },
                  latestSubjectCodes: ["266"],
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
    subjectPage: vi.fn((code: string) =>
      Promise.resolve(
        code === "266"
          ? {
              subject: compSci,
              grades: sampleGrades,
              range: undefined,
              gpaSeries: [],
              courses: { items: [], total: 142 },
              courseRows: [],
            }
          : undefined,
      ),
    ),
    subjects: vi.fn(() => Promise.resolve(new Map([["266", compSci]]))),
  } as unknown as VisitorApi;
}

describe("OG image endpoints", () => {
  it("returns 200 1200x630 PNG for a valid course code and 404 for invalid codes", async () => {
    const api = fakeApi();
    const ok = await courseOgResponse(api, "gxsj");
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe("image/png");
    expect(ok.headers.get("cache-control")).toBe("public, max-age=86400");
    const buf = Buffer.from(await ok.arrayBuffer());
    expect(buf.readUInt32BE(16)).toBe(1200);
    expect(buf.readUInt32BE(20)).toBe(630);

    expect((await courseOgResponse(api, "not-a-code!")).status).toBe(404);
    expect((await courseOgResponse(api, "zzzz")).status).toBe(404);
  });

  it("returns 200 1200x630 PNG for a valid subject code and 404 for invalid codes", async () => {
    const api = fakeApi();
    const ok = await subjectOgResponse(api, "266");
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe("image/png");
    expect(ok.headers.get("cache-control")).toBe("public, max-age=86400");

    expect((await subjectOgResponse(api, "bad/code")).status).toBe(404);
    expect((await subjectOgResponse(api, "99999")).status).toBe(404);
  });

  it("returns 200 1200x630 PNG for shortlist with or without courses param", async () => {
    const api = fakeApi();
    const generic = await shortlistOgResponse(api, null);
    expect(generic.status).toBe(200);
    expect(generic.headers.get("content-type")).toBe("image/png");
    expect(generic.headers.get("cache-control")).toBe("public, max-age=86400");

    const shared = await shortlistOgResponse(api, "gxsj");
    expect(shared.status).toBe(200);
    expect(shared.headers.get("content-type")).toBe("image/png");
  });
});
