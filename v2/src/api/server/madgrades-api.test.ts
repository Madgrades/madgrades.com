import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CourseService } from "../../gen/madgrades/v2/course_pb.ts";
import { CoursePageService } from "../../gen/madgrades/v2/course_page_pb.ts";
import {
  ExploreEntity,
  ExplorePageService,
  ExploreSort,
  type ShowExplorePageRequest,
} from "../../gen/madgrades/v2/explore_page_pb.ts";
import {
  SearchPageService,
  SearchPageSort,
  type ShowSearchPageRequest,
} from "../../gen/madgrades/v2/search_page_pb.ts";
import { InstructorPageService } from "../../gen/madgrades/v2/instructor_page_pb.ts";
import { Program_Kind } from "../../gen/madgrades/v2/program_pb.ts";
import { SubjectService } from "../../gen/madgrades/v2/subject_pb.ts";
import { SubjectPageService } from "../../gen/madgrades/v2/subject_page_pb.ts";
import { Term_Season, TermService } from "../../gen/madgrades/v2/term_pb.ts";
import { VersionService } from "../../gen/madgrades/v2/version_pb.ts";
import { ApiTiming } from "./api-timing.ts";
import { MadgradesApi, type Warmup } from "./madgrades-api.ts";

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
 * List calls it had open at once; GetVersion waits on `version`. The course
 * list's item `n` is the course `courseIdAt(n)`, which may throw.
 */
function fakeApi(
  version: () => Promise<string>,
  buildRevision = "",
  courseIdAt: (n: number) => number = (n) => n,
) {
  const requests: { method: string; request: Page }[] = [];
  const pageRequests: (ShowExplorePageRequest | ShowSearchPageRequest)[] = [];
  const counts = { open: 0, mostOpen: 0, getVersion: 0, getCourseGrades: 0 };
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
        return { dataVersion: await version(), buildRevision };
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
    service(ExplorePageService, {
      showExplorePage: (request) => {
        pageRequests.push(request);
        return {
          rows: [
            {
              resource: "courses/c1",
              code: "gxsj",
              displayName: "Algorithms",
              codes: ["COMP SCI 577"],
              graded: 900,
              averageGraded: 45,
              gpa: 3.1,
            },
          ],
          totalCount: 16,
          pageCount: 2,
          subjects: [
            { resource: "subjects/266", displayName: "Computer Sciences" },
          ],
          instructors: [],
          firstTerm: {
            name: "terms/972",
            displayName: "Fall 1996",
            season: Term_Season.FALL,
            year: 1996,
          },
        };
      },
    });
    service(SearchPageService, {
      showSearchPage: (request) => {
        pageRequests.push(request);
        if (request.designations.includes("level/gone")) {
          throw new ConnectError(
            'designations has "level/gone", which isn\'t a designation.',
            Code.InvalidArgument,
          );
        }
        if (request.query === "bad") {
          throw new ConnectError("sort isn't a sort.", Code.InvalidArgument);
        }
        return {
          courses: [
            {
              course: "courses/c1",
              code: "abcd",
              title: "Theatre",
              codes: ["THEATRE 100"],
              grades: { aCount: 30, abCount: 10, bCount: 5 },
              lastTerm: {
                name: "terms/1264",
                displayName: "Spring 2026",
                season: Term_Season.SPRING,
                year: 2026,
              },
              recentTerms: [
                {
                  name: "terms/1264",
                  displayName: "Spring 2026",
                  season: Term_Season.SPRING,
                  year: 2026,
                },
              ],
              recentGradedPerYear: 15,
            },
          ],
          totalCount: 1,
          pageCount: 1,
          instructors: [
            { resource: "instructors/0006043085", displayName: "MARC RENAULT" },
          ],
          correctedQuery: request.query === "theatrre" ? "theatre" : "",
          designations: request.designations.map((slug) => ({
            slug,
            category: "Core GenEd",
            value: "Social & Behavioral Science",
            courseCount: 691,
          })),
          allDesignations: request.listDesignations
            ? [
                {
                  slug: "level/advanced",
                  category: "Level",
                  value: "Advanced",
                  courseCount: 1500,
                },
              ]
            : [],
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
      getCourseGrades: (request) => {
        counts.getCourseGrades++;
        return { name: request.name };
      },
      listCourses: (request) =>
        listed("courses", request, () => ({
          courses: pageOf(1_150, request).map((n) => ({
            name: `courses/${String(courseIdAt(n))}`,
            code: `code${String(courseIdAt(n))}`,
          })),
          totalSize: 1_150,
        })),
    });
  });
  return { transport, requests, pageRequests, counts };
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

  it("reads every graded course's code a few pages at a time, once a version", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport);
    const read = () =>
      api.forVisitor(undefined, new ApiTiming()).gradedCourseCodes();

    const [codes] = await Promise.all([read(), read()]);

    expect(codes).toEqual(
      Array.from({ length: 1_150 }, (_, n) => `code${String(n)}`),
    );
    expect(fake.counts.mostOpen).toBe(4);
    await read();
    expect(fake.requests).toHaveLength(12);
    expect(fake.requests[0]?.request).toMatchObject({ filter: "graded >= 1" });
  });

  it("stops reading courses at the first failed page, and reads again next time", async () => {
    let failing = true;
    const fake = fakeApi(
      () => Promise.resolve("v1"),
      "",
      (n) => {
        if (failing && n === 200) {
          throw new ConnectError("no data", Code.Internal);
        }
        return n;
      },
    );
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    await expect(api.gradedCourseCodes()).rejects.toThrow("no data");
    // Long enough for the pages still open to answer and start others.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(fake.requests.length).toBeLessThan(12);
    failing = false;
    expect(await api.gradedCourseCodes()).toHaveLength(1_150);
  });

  it("refuses a course list with one read twice and another missed", async () => {
    // A release that lands mid-read shifts what is on the later pages.
    const fake = fakeApi(
      () => Promise.resolve("v1"),
      "",
      (n) => (n < 500 ? n : n - 1),
    );
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    await expect(api.gradedCourseCodes()).rejects.toThrow(
      "Read 1149 of 1150 courses with grades",
    );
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

  it("keeps core metadata cached when high-cardinality queries evict the query cache", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport, Date.now, 2).forVisitor(
      undefined,
      new ApiTiming(),
    );

    await Promise.all([api.subjects(), api.terms()]);
    const listRequests = fake.requests.length;

    // Fill and overflow the small query cache with distinct course-grade keys.
    await api.courseGrades("c1");
    await api.courseGrades("c2");
    await api.courseGrades("c3");
    await api.courseGrades("c4");

    // Core metadata remains cached without re-fetching subjects or terms.
    await Promise.all([api.subjects(), api.terms()]);
    expect(fake.requests).toHaveLength(listRequests);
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

describe("MadgradesApi page methods", () => {
  it("asks for an explore page and converts its view", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );

    const view = await api.explorePage({
      entity: "instructor",
      sort: "averageGraded",
      ascending: true,
      subjects: ["266"],
      instructors: ["0006043085"],
      minGraded: undefined,
      minAverageGraded: 0,
      page: 2,
    });

    expect(fake.pageRequests[0]).toMatchObject({
      entity: ExploreEntity.INSTRUCTORS,
      sort: ExploreSort.AVERAGE_GRADED,
      ascending: true,
      subjects: ["subjects/266"],
      instructors: ["instructors/0006043085"],
      minAverageGraded: 0,
      page: 2,
    });
    expect(fake.pageRequests[0]).not.toHaveProperty("minGraded");
    expect(view).toEqual({
      rows: [
        {
          id: "c1",
          code: "gxsj",
          name: "Algorithms",
          codes: ["COMP SCI 577"],
          graded: 900,
          averageGraded: 45,
          gpa: 3.1,
          courseCount: 0,
        },
      ],
      pages: 2,
      subjects: [{ id: "266", label: "Computer Sciences" }],
      instructors: [],
      firstTerm: { code: 972, season: "fall", year: 1996, label: "Fall 1996" },
    });
  });

  it("asks for a search page and says what search corrected", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );
    const request = {
      query: "theatrre",
      subjects: [],
      instructors: ["0006043085"],
      sort: "number_desc" as const,
      page: 1,
      compareWith: "c9",
      levels: [200, 700],
    };

    const corrected = await api.searchPage(request);
    const exact = await api.searchPage({ ...request, query: "theatre" });

    expect(fake.pageRequests[0]).toMatchObject({
      query: "theatrre",
      instructors: ["instructors/0006043085"],
      sort: SearchPageSort.NUMBER_DESCENDING,
      compareCourse: "courses/c9",
      levels: [200, 700],
    });
    expect(corrected).toEqual({
      exactMatches: [],
      courses: [
        {
          id: "c1",
          code: "abcd",
          title: "Theatre",
          codes: ["THEATRE 100"],
          cues: {
            grades: {
              kind: "graded",
              counts: { A: 30, AB: 10, B: 5, BC: 0, C: 0, D: 0, F: 0 },
            },
            lastTerm: {
              code: 1264,
              season: "spring",
              year: 2026,
              label: "Spring 2026",
            },
            recentTerms: [
              {
                code: 1264,
                season: "spring",
                year: 2026,
                label: "Spring 2026",
              },
            ],
            gradedPerYear: 15,
          },
        },
      ],
      total: 1,
      pages: 1,
      subjects: [],
      instructors: [{ id: "0006043085", label: "MARC RENAULT" }],
      compareCourse: undefined,
      correctedQuery: "theatre",
      matchingInstructors: [],
      designations: [],
      allDesignations: [],
      matchingDesignations: [],
      matchingDesignationsLead: false,
    });
    expect(exact.correctedQuery).toBeUndefined();
  });

  it("asks for catalog designations and names them for the heading", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );
    const view = await api.searchPage({
      query: "",
      subjects: [],
      instructors: [],
      sort: "relevance",
      page: 1,
      compareWith: undefined,
      designations: ["core-gened/social-and-behavioral-science"],
    });
    expect(fake.pageRequests[0]).toMatchObject({
      designations: ["core-gened/social-and-behavioral-science"],
    });
    expect(view?.designations).toEqual([
      {
        slug: "core-gened/social-and-behavioral-science",
        category: "Core GenEd",
        value: "Social & Behavioral Science",
        courseCount: 691,
      },
    ]);
    expect(view?.allDesignations).toEqual([]);
  });

  it("asks for every designation for the filter's choices", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );
    const view = await api.searchPage({
      query: "",
      subjects: [],
      instructors: [],
      sort: "relevance",
      page: 1,
      compareWith: undefined,
      listDesignations: true,
    });
    expect(fake.pageRequests[0]).toMatchObject({
      listDesignations: true,
      // Certificates and options would take the majors' places.
      programKinds: [Program_Kind.MAJOR],
    });
    expect(view.allDesignations).toEqual([
      {
        slug: "level/advanced",
        category: "Level",
        value: "Advanced",
        courseCount: 1500,
      },
    ]);
  });

  it("is undefined for a designation the API doesn't have, and throws other refusals", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const api = new MadgradesApi(fake.transport).forVisitor(
      undefined,
      new ApiTiming(),
    );
    const request = {
      query: "",
      subjects: [],
      instructors: [],
      sort: "relevance" as const,
      page: 1,
      compareWith: undefined,
    };
    await expect(
      api.searchPage({ ...request, designations: ["level/gone"] }),
    ).resolves.toBeUndefined();
    await expect(api.searchPage({ ...request, query: "bad" })).rejects.toThrow(
      ConnectError,
    );
    // Another bad argument beside a list is a bug, not a list that's gone.
    await expect(
      api.searchPage({
        ...request,
        query: "bad",
        designations: ["level/elementary"],
      }),
    ).rejects.toThrow(ConnectError);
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

    expect(await api.courseGrades("c1")).toBeDefined();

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

    await api.courseGrades("c1");
    version.open();
    await vi.waitFor(async () => {
      await api.courseGrades("c2");
      expect(fake.counts.getVersion).toBe(1);
    });
    await api.courseGrades("c1");

    expect(fake.counts.getCourseGrades).toBe(2);
  });

  it("checks a stale version in the background and keeps answering", async () => {
    let now = 1_000_000;
    let answer: () => Promise<string> = () => Promise.resolve("v1");
    const fake = fakeApi(() => answer());
    const api = new MadgradesApi(fake.transport, () => now).forVisitor(
      undefined,
      new ApiTiming(),
    );
    await api.courseGrades("c1");
    await vi.waitFor(() => {
      expect(fake.counts.getVersion).toBe(1);
    });
    await api.courseGrades("c1");
    expect(fake.counts.getCourseGrades).toBe(1);

    const recheck = gate();
    answer = async () => {
      await recheck.promise;
      return "v2";
    };
    now += 61_000;

    // The check is open; the cached answer comes back without waiting.
    await api.courseGrades("c1");
    expect(fake.counts.getCourseGrades).toBe(1);
    await vi.waitFor(() => {
      expect(fake.counts.getVersion).toBe(2);
    });

    recheck.open();
    await vi.waitFor(async () => {
      await api.courseGrades("c1");
      expect(fake.counts.getCourseGrades).toBe(2);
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

    await api.courseGrades("c1");
    await vi.waitFor(() => {
      expect(console.error).toHaveBeenCalledTimes(1);
    });
    fail = false;
    await api.courseGrades("c2");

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

  it("asks GetVersion afresh for the release it serves now", async () => {
    let version = "v1";
    const fake = fakeApi(() => Promise.resolve(version));
    const api = new MadgradesApi(fake.transport);
    expect((await api.currentVersion(1_000))?.dataVersion).toBe("v1");
    version = "v2";
    expect((await api.currentVersion(1_000))?.dataVersion).toBe("v2");
    expect(fake.counts.getVersion).toBe(2);
  });

  it("gives the commit api-v2 was built from", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"), "41845b0f4376");
    expect(
      await new MadgradesApi(fake.transport).currentVersion(1_000),
    ).toStrictEqual({ dataVersion: "v1", buildRevision: "41845b0f4376" });
  });

  it("has no build commit when api-v2 reports none", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    expect(
      await new MadgradesApi(fake.transport).currentVersion(1_000),
    ).toStrictEqual({ dataVersion: "v1", buildRevision: undefined });
  });

  it("has no current release while GetVersion fails", async () => {
    const fake = fakeApi(() =>
      Promise.reject(new ConnectError("no data yet", Code.Unavailable)),
    );
    expect(
      await new MadgradesApi(fake.transport).currentVersion(1_000),
    ).toBeUndefined();
  });
});

describe("MadgradesApi warm-up", () => {
  it("warms the first version once it is known", async () => {
    const fake = fakeApi(() => Promise.resolve("v1"));
    const server = new MadgradesApi(fake.transport);
    const warmed: string[] = [];
    server.onNewVersion((version) => {
      warmed.push(version);
      return Promise.resolve();
    });
    server.dataVersion({});
    await vi.waitFor(() => {
      expect(warmed).toEqual(["v1"]);
    });
    expect(server.warmupVersion).toBe("v1");
  });

  it("fills a new release before visitors move to it", async () => {
    let now = 1_000_000;
    let answer = "v1";
    const fake = fakeApi(() => Promise.resolve(answer));
    const server = new MadgradesApi(fake.transport, () => now);
    const finish = gate();
    server.onNewVersion(async (version) => {
      if (version === "v2") {
        await server.forWarmup(version, new ApiTiming()).courseGrades("c1");
        await finish.promise;
      }
    });
    const visitor = server.forVisitor(undefined, new ApiTiming());
    await visitor.courseGrades("c1");
    await vi.waitFor(() => {
      expect(server.warmupVersion).toBe("v1");
    });
    await visitor.courseGrades("c1");
    expect(fake.counts.getCourseGrades).toBe(1);

    answer = "v2";
    now += 61_000;
    await visitor.courseGrades("c1");
    await vi.waitFor(() => {
      expect(fake.counts.getCourseGrades).toBe(2);
    });
    // Warming: visitors keep v1's answers, the warm-up renders v2.
    expect(server.warmupVersion).toBe("v2");
    expect(server.dataVersion({})).toBe("v1");
    await visitor.courseGrades("c1");
    expect(fake.counts.getCourseGrades).toBe(2);

    finish.open();
    await vi.waitFor(() => {
      expect(server.dataVersion({})).toBe("v2");
    });
    // Visitors find v2 already loaded.
    await visitor.courseGrades("c1");
    expect(fake.counts.getCourseGrades).toBe(2);
    expect(fake.counts.getVersion).toBe(2);
  });

  describe("its time limit", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    async function newRelease(warmup: Warmup) {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      let now = 1_000_000;
      let answer = "v1";
      const fake = fakeApi(() => Promise.resolve(answer));
      const server = new MadgradesApi(fake.transport, () => now);
      server.onNewVersion((version, signal) =>
        version === "v2" ? warmup(version, signal) : Promise.resolve(),
      );
      server.dataVersion({});
      await vi.waitFor(() => {
        expect(server.dataVersion({})).toBe("v1");
      });
      answer = "v2";
      now += 61_000;
      server.dataVersion({});
      await vi.waitFor(() => {
        expect(server.warmupVersion).toBe("v2");
      });
      return server;
    }

    it("moves visitors on after 60 s and aborts a warm-up that hasn't settled", async () => {
      let aborted = false;
      const server = await newRelease((_, signal) => {
        signal.addEventListener("abort", () => {
          aborted = true;
        });
        return new Promise(() => undefined);
      });
      await vi.advanceTimersByTimeAsync(59_000);
      expect(server.dataVersion({})).toBe("v1");
      expect(aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1_001);
      expect(server.dataVersion({})).toBe("v2");
      expect(aborted).toBe(true);
    });

    it("moves visitors on at once when the warm-up fails", async () => {
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      const server = await newRelease(() =>
        Promise.reject(new Error("render failed")),
      );
      await vi.waitFor(() => {
        expect(server.dataVersion({})).toBe("v2");
      });
      expect(console.error).toHaveBeenCalledWith(
        "Cache warm-up failed",
        expect.any(Error),
      );
    });
  });
});
