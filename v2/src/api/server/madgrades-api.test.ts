import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CourseService } from "../../gen/madgrades/v2/course_pb.ts";
import { CoursePageService } from "../../gen/madgrades/v2/course_page_pb.ts";
import { InstructorPageService } from "../../gen/madgrades/v2/instructor_page_pb.ts";
import { SubjectService } from "../../gen/madgrades/v2/subject_pb.ts";
import { SubjectPageService } from "../../gen/madgrades/v2/subject_page_pb.ts";
import { Term_Season, TermService } from "../../gen/madgrades/v2/term_pb.ts";
import { VersionService } from "../../gen/madgrades/v2/version_pb.ts";
import { ApiTiming } from "./api-timing.ts";
import { MadgradesApi } from "./madgrades-api.ts";

interface Page {
  readonly skip: number;
  readonly pageSize: number;
  readonly pageToken: string;
}

/** A page of `total` numbered items, as api-v2 serves `skip` and `page_size`. */
function pageOf(total: number, request: Page): number[] {
  const end = Math.min(total, request.skip + request.pageSize);
  return Array.from(
    { length: Math.max(0, end - request.skip) },
    (_, i) => request.skip + i,
  );
}

/** A promise and the function that settles it, for calls held open. */
function gate() {
  const { promise, resolve } = Promise.withResolvers<undefined>();
  return {
    promise,
    open: () => {
      resolve(undefined);
    },
  };
}

/**
 * A fake api-v2 for the client's call pattern: 250 subjects, 205 terms,
 * courses, and the course page of `c1`. It records each List request and the most
 * List calls it had open at once; GetVersion waits on `version`.
 */
function fakeApi(version: () => Promise<string>) {
  const requests: { method: string; request: Page }[] = [];
  const counts = { open: 0, mostOpen: 0, getVersion: 0, getCourse: 0 };
  async function listed<T>(method: string, request: Page, items: () => T) {
    requests.push({ method, request });
    counts.open++;
    counts.mostOpen = Math.max(counts.mostOpen, counts.open);
    // Held for a moment so calls that run in parallel overlap.
    await new Promise((resolve) => setTimeout(resolve, 5));
    counts.open--;
    return items();
  }
  const transport = createRouterTransport(({ service }) => {
    service(VersionService, {
      async getVersion() {
        counts.getVersion++;
        return { dataVersion: await version() };
      },
    });
    service(SubjectService, {
      listSubjects: (request) =>
        listed("subjects", request, () => ({
          subjects: pageOf(250, request).map((n) => ({
            name: `subjects/${String(n)}`,
          })),
          totalSize: 250,
        })),
    });
    service(TermService, {
      listTerms: (request) =>
        listed("terms", request, () => ({
          terms: pageOf(205, request).map((n) => ({
            name: `terms/${String(1000 + n)}`,
            season: Term_Season.FALL,
          })),
          totalSize: 205,
        })),
    });
    service(CoursePageService, {
      showCoursePage: (request) => {
        if (request.name !== "courses/c1") {
          throw new ConnectError("no such course", Code.NotFound);
        }
        const fall = {
          name: "terms/1252",
          displayName: "Fall 2024",
          season: Term_Season.FALL,
          year: 2024,
        };
        const spring = {
          name: "terms/1254",
          displayName: "Spring 2025",
          season: Term_Season.SPRING,
          year: 2025,
        };
        const counts = { a: 3n, ab: 0n, b: 1n, bc: 0n, c: 0n, d: 0n, f: 0n };
        return {
          course: {
            course: { name: "courses/c1", number: "577" },
            selection: request.selection ?? {},
            cumulative: counts,
            grades: counts,
            firstTerm: fall,
            lastTerm: fall,
            instructors: [
              {
                instructor: "instructors/7",
                displayName: "ONE",
                gpa: 3.75,
                firstYear: 2020,
                lastYear: 2024,
              },
            ],
            terms: [{ term: fall, gpa: 3.75 }],
            gpaSeries: [{ term: fall, grades: counts }, { term: spring }],
          },
        };
      },
    });
    service(InstructorPageService, {
      showInstructorPage: (request) => {
        if (request.name !== "instructors/7") {
          throw new ConnectError("no such instructor", Code.NotFound);
        }
        const spring = {
          name: "terms/1254",
          displayName: "Spring 2025",
          season: Term_Season.SPRING,
          year: 2025,
        };
        const counts = { a: 3n, ab: 0n, b: 1n, bc: 0n, c: 0n, d: 0n, f: 0n };
        return {
          instructor: {
            name: "instructors/7",
            displayName: "ONE",
            graded: 4,
            gradeReports: 1,
            gpa: 3.75,
          },
          grades: counts,
          firstTerm: spring,
          lastTerm: spring,
          gpaSeries: [{ term: spring, grades: counts }],
          courses: [
            {
              course: {
                name: "courses/c1",
                number: "577",
                subjects: ["subjects/266"],
              },
              grades: counts,
              firstYear: 2025,
              lastYear: 2025,
            },
            {
              course: { name: "courses/c2", number: "699" },
              firstYear: 2024,
              lastYear: 2025,
            },
          ],
        };
      },
    });
    service(SubjectPageService, {
      showSubjectPage: (request) => {
        requests.push({ method: "showSubjectPage", request });
        if (request.name !== "subjects/266") {
          throw new ConnectError("no such subject", Code.NotFound);
        }
        const spring = {
          name: "terms/1254",
          displayName: "Spring 2025",
          season: Term_Season.SPRING,
          year: 2025,
        };
        const counts = { a: 3n, ab: 0n, b: 1n, bc: 0n, c: 0n, d: 0n, f: 0n };
        return {
          subject: {
            name: "subjects/266",
            displayName: "Computer Sciences",
            abbreviation: "COMP SCI",
            graded: 4,
            gradeReports: 1,
            gpa: 3.75,
          },
          grades: counts,
          firstTerm: spring,
          lastTerm: spring,
          gpaSeries: [{ term: spring, grades: counts }],
          courses: [
            {
              name: "courses/c1",
              number: "577",
              subjects: ["subjects/266"],
              graded: 4,
              gradeReports: 1,
              gpa: 3.75,
            },
          ],
          totalSize: 31,
        };
      },
    });
    service(CourseService, {
      getCourse: (request) => {
        counts.getCourse++;
        return { name: request.name };
      },
    });
  });
  return { transport, requests, counts };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MadgradesApi lists", () => {
  it("reads the first page, then every other page at once with skip", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    const subjects = await api.subjects();

    expect(subjects.size).toBe(250);
    expect(
      fake.requests.map((r) => [r.request.skip, r.request.pageToken]),
    ).toEqual([
      [0, ""],
      [100, ""],
      [200, ""],
    ]);
    expect(fake.counts.mostOpen).toBe(2);
  });

  it("reads every term", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    expect((await api.terms()).size).toBe(205);
    expect(fake.requests).toHaveLength(3);
  });

  it("shares one read between identical calls in flight", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport);

    const [a, b] = await Promise.all([
      api.forVisitor("10.0.0.1", new ApiTiming()).subjects(),
      api.forVisitor("10.0.0.2", new ApiTiming()).subjects(),
    ]);

    expect(a).toBe(b);
    expect(fake.requests).toHaveLength(3);
  });
});

describe("MadgradesApi course page", () => {
  it("converts the page the API shapes", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    const page = await api.coursePage(
      "c1",
      { instructorId: "7", termCode: undefined },
      undefined,
    );

    expect(page?.compared).toBeUndefined();
    const view = page?.course.view;
    expect(view?.selection).toEqual({ instructorId: "7", termCode: undefined });
    expect(view?.grades).toEqual({
      kind: "graded",
      counts: { A: 3, AB: 0, B: 1, BC: 0, C: 0, D: 0, F: 0 },
    });
    expect(view?.instructorOptions).toEqual([
      { id: "7", name: "ONE", gpa: 3.75, years: { first: 2020, last: 2024 } },
    ]);
    expect(view?.termOptions.map((t) => t.label)).toEqual(["Fall 2024"]);
    expect(view?.gpaSeries.map((p) => p.kind)).toEqual(["graded", "no-grades"]);
    expect(view?.range?.first.code).toBe(1252);
  });

  it("is undefined for a course that doesn't exist", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    expect(
      await api.coursePage(
        "nope",
        { instructorId: undefined, termCode: undefined },
        undefined,
      ),
    ).toBeUndefined();
  });
});

describe("MadgradesApi instructor page", () => {
  it("converts the page the API shapes", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    const page = await api.instructorPage("7");

    expect(page?.instructor).toMatchObject({ id: "7", name: "ONE", gpa: 3.75 });
    expect(page?.grades).toEqual({
      kind: "graded",
      counts: { A: 3, AB: 0, B: 1, BC: 0, C: 0, D: 0, F: 0 },
    });
    expect(page?.range?.first.code).toBe(1254);
    expect(page?.gpaSeries.map((p) => p.kind)).toEqual(["graded"]);
    expect(
      page?.courses.map((c) => [
        c.course.id,
        c.course.subjectCodes,
        c.grades.kind,
        c.years,
      ]),
    ).toEqual([
      ["c1", ["266"], "graded", { first: 2025, last: 2025 }],
      ["c2", [], "none", { first: 2024, last: 2025 }],
    ]);
  });

  it("is undefined for an instructor who doesn't exist", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    expect(await api.instructorPage("8")).toBeUndefined();
  });
});

describe("MadgradesApi subject page", () => {
  it("reads the subject page's page of courses in one call", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    const page = await api.subjectPage("266", {
      orderBy: "gpa desc",
      offset: 15,
      pageSize: 15,
    });

    expect(fake.requests).toContainEqual({
      method: "showSubjectPage",
      request: expect.objectContaining({
        name: "subjects/266",
        orderBy: "gpa desc",
        skip: 15,
        pageSize: 15,
      }) as unknown,
    });
    expect(page?.subject).toMatchObject({
      code: "266",
      name: "Computer Sciences",
      abbreviation: "COMP SCI",
    });
    expect(page?.grades.kind).toBe("graded");
    expect(page?.range?.last.code).toBe(1254);
    expect(page?.gpaSeries.map((p) => p.kind)).toEqual(["graded"]);
    expect(page?.courses.items.map((c) => [c.id, c.gpa])).toEqual([
      ["c1", 3.75],
    ]);
    expect(page?.courses.total).toBe(31);
  });

  it("is undefined for a subject that doesn't exist", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    expect(
      await api.subjectPage("999", { orderBy: "", offset: 0, pageSize: 15 }),
    ).toBeUndefined();
  });
});

describe("MadgradesApi data version", () => {
  it("does not hold calls until the first version answers", async () => {
    const version = gate();
    const fake = fakeApi(async () => {
      await version.promise;
      return "v1";
    });
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    expect(await api.course("c1")).toMatchObject({ id: "c1" });

    version.open();
    await vi.waitFor(() => {
      expect(fake.counts.getVersion).toBe(1);
    });
  });

  it("keeps what loaded before the first version under that version", async () => {
    const version = gate();
    const fake = fakeApi(async () => {
      await version.promise;
      return "v1";
    });
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    await api.course("c1");
    version.open();
    await vi.waitFor(async () => {
      await api.course("c2");
      expect(fake.counts.getVersion).toBe(1);
    });
    await api.course("c1");

    expect(fake.counts.getCourse).toBe(2);
  });

  it("checks a stale version in the background and keeps answering", async () => {
    let now = 1_000_000;
    let answer: () => Promise<string> = () => Promise.resolve("v1");
    const fake = fakeApi(() => answer());
    const api = new MadgradesApi(fake.transport, () => now).forVisitor(
      undefined,
      new ApiTiming(),
    );
    await api.course("c1");
    await vi.waitFor(() => {
      expect(fake.counts.getVersion).toBe(1);
    });
    await api.course("c1");
    expect(fake.counts.getCourse).toBe(1);

    const recheck = gate();
    answer = async () => {
      await recheck.promise;
      return "v2";
    };
    now += 61_000;

    // The check is open; the cached answer comes back without waiting.
    await api.course("c1");
    expect(fake.counts.getCourse).toBe(1);
    await vi.waitFor(() => {
      expect(fake.counts.getVersion).toBe(2);
    });

    recheck.open();
    await vi.waitFor(async () => {
      await api.course("c1");
      expect(fake.counts.getCourse).toBe(2);
    });
  });

  it("retries the version check after it fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    let fail = true;
    const fake = fakeApi(() =>
      fail ? Promise.reject(new Error("down")) : Promise.resolve("v1"),
    );
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    await api.course("c1");
    await vi.waitFor(() => {
      expect(console.error).toHaveBeenCalledTimes(1);
    });
    fail = false;
    await api.course("c2");

    expect(fake.counts.getVersion).toBe(2);
  });
});

describe("MadgradesApi health", () => {
  it("answers when GetVersion does", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    expect(await new MadgradesApi(fake.transport).answers(1_000)).toBe(true);
  });

  it("does not answer when GetVersion fails", async () => {
    const fake = fakeApi(() =>
      Promise.reject(new ConnectError("no data yet", Code.Unavailable)),
    );
    expect(await new MadgradesApi(fake.transport).answers(1_000)).toBe(false);
  });
});
