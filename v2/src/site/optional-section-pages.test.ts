import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import { CourseService } from "../gen/madgrades/v2/course_pb.ts";
import { CoursePageService } from "../gen/madgrades/v2/course_page_pb.ts";
import { SubjectService } from "../gen/madgrades/v2/subject_pb.ts";
import { SubjectPageService } from "../gen/madgrades/v2/subject_page_pb.ts";
import { Term_Season, TermService } from "../gen/madgrades/v2/term_pb.ts";
import { VersionService } from "../gen/madgrades/v2/version_pb.ts";
import { noStoreCacheControl } from "./cache-control.ts";
import { noFlags } from "./flags/flag-evaluation.ts";
import CourseRoute from "../pages/courses/[...path].astro";
import SubjectRoute from "../pages/subjects/[...path].astro";
// Astro doesn't export the class the Container API renders through; a spy on
// it is the only way to give a page a client address.
import { FetchState } from "../../node_modules/astro/dist/core/fetch/fetch-state.js";
import { ApiTiming } from "../api/server/api-timing.ts";
import { MadgradesApi, type VisitorApi } from "../api/server/madgrades-api.ts";

// The subject and course routes, src/pages/**/[...path].astro, are tested
// here: a test under src/pages would ship in the server as a route
// (route-files.test.ts). Each render gets its own fake api-v2.
const site = vi.hoisted(() => ({
  api: undefined as (() => VisitorApi) | undefined,
}));
vi.mock("../api/server/site-api.ts", () => ({
  apiForRequest: () => {
    if (site.api === undefined) {
      throw new Error("no fake API");
    }
    return site.api();
  },
}));

/** Which of the fake api-v2's calls fail, and with what. */
interface Failures {
  subjectPage?: Code;
  subjectEnrollment?: Code;
  /** The subject's one-row page, the course page's subject GPA baseline. */
  subjectBaseline?: Code;
  coursePage?: Code;
  courseEnrollment?: Code;
}

const terms = [
  { name: "terms/1252", season: Term_Season.FALL, year: 2024 },
  { name: "terms/1254", season: Term_Season.SPRING, year: 2025 },
].map((term) => ({ ...term, displayName: `Term ${term.name}` }));
const subject = {
  name: "subjects/266",
  abbreviation: "COMP SCI",
  displayName: "Computer Sciences",
};
const course = {
  name: "courses/c1",
  code: "gxsj",
  number: "577",
  title: "Introduction to Algorithms",
  subjects: ["subjects/266"],
};

function fail(code: Code | undefined): void {
  if (code !== undefined) {
    throw new ConnectError("fake api-v2 failure", code);
  }
}

/** A fake api-v2 with one subject, one course and two terms. */
function fakeApi(failures: Failures): MadgradesApi {
  const transport = createRouterTransport(({ service }) => {
    service(VersionService, {
      getVersion: () => ({ dataVersion: "v1" }),
    });
    service(TermService, {
      listTerms: () => ({ terms, totalSize: terms.length }),
      getTermGrades: () => ({}),
    });
    service(SubjectService, {
      listSubjects: () => ({ subjects: [subject], totalSize: 1 }),
    });
    service(CourseService, {
      listCourses: () => ({ courses: [course], totalSize: 1 }),
      getCourseGrades: () => ({}),
      listCourseOfferings: () => {
        fail(failures.courseEnrollment);
        return {
          courseOfferings: terms.map((term) => ({
            term: term.name,
            sections: [{ component: "LEC", enrollment: 120 }],
          })),
          totalSize: terms.length,
        };
      },
    });
    service(SubjectPageService, {
      showSubjectPage: (request) => {
        if (request.includeEnrollment) {
          fail(failures.subjectEnrollment);
          return {
            subject,
            enrollmentSeries: terms.map((term) => ({
              term,
              students: 900,
            })),
          };
        }
        if (request.pageSize === 1) {
          fail(failures.subjectBaseline);
          return { subject };
        }
        fail(failures.subjectPage);
        return { subject, courses: [course], totalSize: 1 };
      },
    });
    service(CoursePageService, {
      showCoursePage: () => {
        fail(failures.coursePage);
        return {
          course: { course, firstTerm: terms[0], lastTerm: terms[1] },
        };
      },
    });
  });
  return new MadgradesApi(transport);
}

async function render(
  route: typeof SubjectRoute,
  path: string,
  failures: Failures = {},
) {
  const api = fakeApi(failures);
  site.api = () => api.forVisitor(undefined, new ApiTiming());
  // The header's search box is a Preact island.
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  const response = await container.renderToResponse(route, {
    partial: false,
    request: new Request(`http://localhost:4321${path}`),
    params: { path: path.split("?")[0]?.split("/").slice(2).join("/") },
    locals: { look: "parity", apiTiming: new ApiTiming(), flags: noFlags },
  });
  return { response, html: await response.text() };
}

const chartTitle = "Students enrolled each term";
const subjectPath = "/subjects/266/computer-sciences";
const coursePath = "/courses/gxsj/introduction-to-algorithms";

let errorLog: MockInstance<typeof console.error>;
beforeEach(() => {
  // The Container API gives a page no client address, and both routes read
  // one for the API's per-visitor limit.
  vi.spyOn(FetchState.prototype, "getClientAddress").mockReturnValue(
    "127.0.0.1",
  );
  errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  site.api = undefined;
});

describe("the subject page", () => {
  it("shows the enrollment chart", async () => {
    const { response, html } = await render(SubjectRoute, subjectPath);
    expect(response.status).toBe(200);
    expect(html).toContain(chartTitle);
    expect(response.headers.has("cache-control")).toBe(false);
    expect(errorLog).not.toHaveBeenCalled();
  });

  it("renders without the chart when its call fails", async () => {
    for (const code of [
      Code.Unavailable,
      Code.ResourceExhausted,
      Code.DeadlineExceeded,
    ]) {
      errorLog.mockClear();
      const { response, html } = await render(SubjectRoute, subjectPath, {
        subjectEnrollment: code,
      });
      expect(response.status).toBe(200);
      expect(html).toContain("Computer Sciences");
      expect(html).not.toContain(chartTitle);
      // Not kept by Cloudflare, so the chart is back once the API is.
      expect(response.headers.get("cache-control")).toBe(noStoreCacheControl);
      expect(errorLog).toHaveBeenCalledOnce();
      expect(errorLog).toHaveBeenCalledWith(
        "Subject enrollment left off the page",
        expect.any(ConnectError),
      );
    }
  });

  it("still fails when the subject's own call does", async () => {
    await expect(
      render(SubjectRoute, subjectPath, { subjectPage: Code.Unavailable }),
    ).rejects.toThrow(ConnectError);
  });
});

describe("the course page", () => {
  it("shows the enrollment chart", async () => {
    const { response, html } = await render(CourseRoute, coursePath);
    expect(response.status).toBe(200);
    expect(html).toContain(chartTitle);
    expect(response.headers.has("cache-control")).toBe(false);
    expect(errorLog).not.toHaveBeenCalled();
  });

  it("renders without the chart when its call fails", async () => {
    for (const code of [Code.Unavailable, Code.ResourceExhausted]) {
      errorLog.mockClear();
      const { response, html } = await render(CourseRoute, coursePath, {
        courseEnrollment: code,
      });
      expect(response.status).toBe(200);
      expect(html).toContain("Introduction to Algorithms");
      expect(html).not.toContain(chartTitle);
      expect(response.headers.get("cache-control")).toBe(noStoreCacheControl);
      expect(errorLog).toHaveBeenCalledOnce();
      expect(errorLog).toHaveBeenCalledWith(
        "Course enrollment left off the page",
        expect.any(ConnectError),
      );
    }
  });

  it("renders without the subject GPA baseline when its call fails", async () => {
    const { response, html } = await render(
      CourseRoute,
      `${coursePath}?baseline=subject`,
      { subjectBaseline: Code.Unavailable },
    );
    expect(response.status).toBe(200);
    expect(html).toContain(chartTitle);
    expect(response.headers.get("cache-control")).toBe(noStoreCacheControl);
    expect(errorLog).toHaveBeenCalledOnce();
    expect(errorLog).toHaveBeenCalledWith(
      "Subject GPA baseline left off the page",
      expect.any(ConnectError),
    );
  });

  it("still fails when the course's own call does", async () => {
    await expect(
      render(CourseRoute, coursePath, { coursePage: Code.Unavailable }),
    ).rejects.toThrow(ConnectError);
  });
});
