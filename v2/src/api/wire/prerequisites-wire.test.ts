import { create } from "@bufbuild/protobuf";
import { describe, expect, it } from "vitest";
import {
  LeadKind,
  ShowCoursePrerequisitesPageResponseSchema,
} from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import { CourseRequisites_ParseCoverage as Coverage } from "../../gen/madgrades/v2/requisites_pb.ts";
import { ShowSubjectPageResponseSchema } from "../../gen/madgrades/v2/subject_page_pb.ts";
import {
  prerequisitesViewFromWire,
  requirementFromTree,
  whereToStartFromWire,
} from "./prerequisites-wire.ts";

const codes: Readonly<Record<string, string>> = { "COMP SCI 300": "bdqr" };
const codeOf = (listing: string) => codes[listing];

// COMP SCI 400's tree from course-db release db-2026-12-11-266437a.
const cs400 = {
  type: "or",
  args: [
    { type: "course", code: "COMP SCI 300", printed: "COMP SCI 300" },
    {
      type: "standing",
      levels: ["graduate/professional"],
      only: false,
      ids: ["standing:graduate-professional"],
    },
    {
      type: "program",
      verb: "declared in",
      names: ["Capstone Certificate in Computer Sciences for Professionals"],
      ids: [
        "program:capstone-certificate-in-computer-sciences-for-professionals",
      ],
    },
  ],
};

describe("requirementFromTree", () => {
  it("reads courses and conditions with their tick keys", () => {
    expect(requirementFromTree(cs400, codeOf)).toEqual({
      kind: "any",
      sameTime: false,
      parts: [
        {
          kind: "course",
          listing: "COMP SCI 300",
          key: "course:bdqr",
          sameTimeOk: false,
          minGrade: undefined,
        },
        {
          kind: "condition",
          condition: { kind: "standing", levels: ["graduate/professional"] },
          key: "standing:graduate-professional",
        },
        {
          kind: "condition",
          condition: {
            kind: "program",
            verb: "declared in",
            names: [
              "Capstone Certificate in Computer Sciences for Professionals",
            ],
          },
          key: "program:capstone-certificate-in-computer-sciences-for-professionals",
        },
      ],
    });
  });

  it("keys a listing no course has by the listing", () => {
    expect(
      requirementFromTree({ type: "course", code: "Math 999" }, codeOf),
    ).toMatchObject({ key: "listing:MATH 999" });
  });

  it("reads a minimum grade and a course allowed at the same time", () => {
    expect(
      requirementFromTree(
        {
          type: "course",
          code: "PSYCH 202",
          min_grade: "C",
          concurrent_ok: true,
        },
        codeOf,
      ),
    ).toMatchObject({ minGrade: "C", sameTimeOk: true });
  });

  it.each([
    ["an unread part", { type: "unparsed", text: "Not open to students" }],
    ["an unknown type", { type: "honors" }],
    [
      "a course before some semester",
      { type: "course", code: "A A E 215", before_term: "Fall 2024" },
    ],
    [
      "a group holding an unread part",
      {
        type: "and",
        args: [{ type: "course", code: "COMP SCI 300" }, { type: "unparsed" }],
      },
    ],
  ])("can't check %s", (_, tree) => {
    expect(requirementFromTree(tree, codeOf)).toBeUndefined();
  });
});

describe("prerequisitesViewFromWire", () => {
  const page = (coverage: Coverage, tree: typeof cs400 | undefined) =>
    create(ShowCoursePrerequisitesPageResponseSchema, {
      course: {
        name: "courses/e449f054-a344-3556-b18a-5333e51ceb82",
        title: "Programming III",
        code: "kfxb",
        number: "400",
      },
      codes: ["COMP SCI 400"],
      requisites: {
        text: "COMP SCI 300, graduate/professional standing, ...",
        parseCoverage: coverage,
        ...(tree === undefined ? {} : { tree }),
        courses: [{ listing: "COMP SCI 300" }],
        source: {
          academicYear: "2026-27",
          url: "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
          archiveUrl:
            "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
          page: 816,
        },
      },
      courses: [
        {
          listing: "COMP SCI 300",
          course: { name: "courses/x", code: "bdqr", title: "Programming II" },
          grades: { a: 10n, ab: 5n, b: 3n, bc: 1n, c: 1n, d: 0n, f: 0n },
          hasPage: true,
        },
      ],
      laterCourses: [
        {
          course: { name: "courses/y", code: "hcmz", title: "Intro to AI" },
          codes: ["COMP SCI 540"],
          kind: LeadKind.ONE_OF,
          parseCoverage: Coverage.FULL,
          tree: { type: "course", code: "COMP SCI 400" },
        },
      ],
    });

  it("builds an understood requirement, its cards and later courses", () => {
    const view = prerequisitesViewFromWire(page(Coverage.FULL, cs400));
    expect(view?.requirement.kind).toBe("understood");
    expect(view?.key).toBe("course:kfxb");
    expect(view?.cards.get("COMP SCI 300")).toMatchObject({
      key: "course:bdqr",
      hasPage: true,
      course: { code: "bdqr", title: "Programming II" },
    });
    expect(view?.later[0]).toMatchObject({
      code: "hcmz",
      kind: "one-of",
      key: "course:hcmz",
    });
    expect(view?.citation).toEqual({
      academicYear: "2026-27",
      archiveUrl:
        "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
      page: 816,
    });
  });

  it("shows a partly read requirement as the Guide's words", () => {
    const view = prerequisitesViewFromWire(page(Coverage.PARTIAL, cs400));
    expect(view?.requirement).toEqual({
      kind: "unclear",
      named: ["COMP SCI 300"],
    });
  });

  it("has no requirement without a tree", () => {
    const view = prerequisitesViewFromWire(page(Coverage.NONE, undefined));
    expect(view?.requirement).toEqual({ kind: "none" });
  });
});

describe("whereToStartFromWire", () => {
  const math221 = {
    course: {
      name: "courses/mmmm",
      code: "mmmm",
      title: "Calculus and Analytic Geometry 1",
    },
    codes: ["MATH 221"],
    laterCount: 900,
    laterSubjectCount: 60,
  };

  it("keeps the two groups apart, with the Guide's words", () => {
    const view = whereToStartFromWire(
      create(ShowSubjectPageResponseSchema, {
        firstCourses: [{ ...math221, requisitesText: "None" }],
        firstCoursesAfterAnother: [
          {
            ...math221,
            course: { ...math221.course, code: "nnnn" },
            requisitesText: "MATH 114 or placement into MATH 221",
          },
        ],
      }),
    );
    expect(view.starting).toEqual([
      {
        code: "mmmm",
        title: "Calculus and Analytic Geometry 1",
        codes: ["MATH 221"],
        grades: { kind: "none" },
        requisites: "None",
      },
    ]);
    expect(
      view.afterAnother.map((course) => [course.code, course.requisites]),
    ).toEqual([["nnnn", "MATH 114 or placement into MATH 221"]]);
  });

  it("shows nothing from an api-v2 that sends only the older lists", () => {
    const view = whereToStartFromWire(
      create(ShowSubjectPageResponseSchema, {
        startingCourses: [math221],
        nextSteps: [math221],
      }),
    );
    expect(view.starting).toEqual([]);
    expect(view.afterAnother).toEqual([]);
  });
});
