import { create } from "@bufbuild/protobuf";
import { describe, expect, it } from "vitest";
import { ShowCoursePrerequisitesPageResponseSchema } from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import { CourseRequisites_ParseCoverage as Coverage } from "../../gen/madgrades/v2/requisites_pb.ts";
import { isMet } from "../../domain/prerequisites/checklist.ts";
import { guideCitation } from "../../domain/prerequisites/guide-requisites.ts";
import { nextRequisites } from "../../domain/prerequisites/next-requisites.ts";
import {
  and,
  audience,
  course,
  or,
  view,
  type LaterFixture,
} from "./prerequisites-view.fixtures.ts";
import { ShowSubjectPageResponseSchema } from "../../gen/madgrades/v2/subject_page_pb.ts";
import {
  prerequisitesViewFromWire,
  requirementFromTree,
  whereToStartFromWire,
} from "./prerequisites-wire.ts";

const codes: Readonly<Record<string, string>> = { "COMP SCI 300": "bdqr" };
const keys = {
  codeOf: (listing: string) => codes[listing],
  courseCode: "kfxb",
};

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

const cs = (code: string) => ({ type: "course", code });

describe("requirementFromTree", () => {
  it("reads courses and conditions with their tick keys", () => {
    expect(requirementFromTree(cs400, keys)).toEqual({
      kind: "any",
      parts: [
        {
          kind: "course",
          listing: "COMP SCI 300",
          key: "course:bdqr",
          timing: "before",
          minGrade: undefined,
        },
        {
          kind: "condition",
          condition: {
            kind: "standing",
            levels: ["graduate/professional"],
            reach: "as-named",
          },
          key: "standing:graduate|standing:graduate-professional|standing:professional",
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
      requirementFromTree({ type: "course", code: "Math 999" }, keys),
    ).toMatchObject({ key: "listing:MATH 999" });
  });

  it("keeps a minimum grade apart from a course only taken", () => {
    expect(
      requirementFromTree(
        {
          type: "course",
          code: "PSYCH 202",
          min_grade: "C",
          concurrent_ok: true,
        },
        keys,
      ),
    ).toMatchObject({
      key: "grade-C:listing:PSYCH 202",
      minGrade: "C",
      timing: "before-or-with",
    });
  });

  it("keeps a course to take in the same semester apart from one taken", () => {
    const parts = { type: "concurrent", args: [cs("COMP SCI 300")] };
    expect(requirementFromTree(parts, keys)).toEqual({
      kind: "course",
      listing: "COMP SCI 300",
      key: "with:course:bdqr",
      timing: "with",
      minGrade: undefined,
    });
  });

  it("reads 'X, or concurrent enrollment in X' as one option", () => {
    expect(
      requirementFromTree(
        {
          type: "or",
          args: [
            cs("COMP SCI 300"),
            { type: "concurrent", args: [cs("COMP SCI 300")] },
          ],
        },
        keys,
      ),
    ).toMatchObject({ key: "course:bdqr", timing: "before-or-with" });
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
    expect(requirementFromTree(tree, keys)).toBeUndefined();
  });
});

describe("tick keys", () => {
  it("counts consent for one course only", () => {
    const consent = { type: "consent", of: "instructor" };
    const key = (courseCode: string) =>
      requirementFromTree(consent, { ...keys, courseCode });
    expect(key("kfxb")).toMatchObject({ key: "consent:instructor@kfxb" });
    expect(key("bdqr")).not.toEqual(key("kfxb"));
  });

  it("keys 'A or B' by both, in any order, and never as A alone", () => {
    const placement = (...ids: string[]) =>
      requirementFromTree({ type: "placement", targets: ["x"], ids }, keys);
    expect(placement("placement:a", "placement:b")).toEqual(
      placement("placement:b", "placement:a"),
    );
    expect(placement("placement:a", "placement:b")).not.toEqual(
      placement("placement:a"),
    );
  });

  it("counts A alone for 'A or B', but not where the names share words", () => {
    const met = (node: Record<string, unknown>, tick: string) => {
      const read = requirementFromTree(node as never, keys);
      return read !== undefined && isMet(read, new Set([tick]));
    };
    // CHEM 103, after a check on MATH 221's page.
    expect(
      met(
        {
          type: "placement",
          targets: ["MATH 211", "MATH 221"],
          ids: ["placement:math-211", "placement:math-221"],
        },
        "placement:math-221",
      ),
    ).toBe(true);
    const programs = (...names: string[]) => ({
      type: "program",
      verb: "declared in",
      names,
      ids: ["program:a", "program:b"],
    });
    expect(met(programs("Kinesiology", "Dance BS"), "program:a")).toBe(true);
    // An undergraduate in Rehabilitation Psychology isn't in either.
    expect(
      met(
        programs(
          "Rehabilitation Psychology",
          "Counseling Psychology graduate program",
        ),
        "program:a",
      ),
    ).toBe(false);
  });

  it("needs every course of 'concurrent enrollment in A and B'", () => {
    const both = requirementFromTree(
      { type: "concurrent", args: [cs("A 1"), cs("A 2")] },
      keys,
    );
    expect(both).toMatchObject({ kind: "all" });
    expect(both && isMet(both, new Set(["with:listing:A 1"]))).toBe(false);
  });

  // HISTORY 323, and the same with graduate standing as a way of its own.
  it("lets graduate standing meet a lower one unless graduates need more", () => {
    const standing = (level: string) => ({ type: "standing", levels: [level] });
    const graduate = standing("graduate/professional");
    const met = (tree: Record<string, unknown>, ticks: readonly string[]) => {
      const read = requirementFromTree(tree as never, keys);
      return read !== undefined && isMet(read, new Set(ticks));
    };
    const checked = "standing:graduate-professional";
    const more = {
      type: "and",
      args: [graduate, { type: "concurrent", args: [cs("HIST SCI 623")] }],
    };
    const apart = { type: "or", args: [standing("junior"), more] };
    expect(met(apart, [checked])).toBe(false);
    expect(met(apart, [checked, "with:listing:HIST SCI 623"])).toBe(true);
    expect(met(apart, ["standing:junior"])).toBe(true);
    const own = {
      type: "or",
      args: [{ type: "and", args: [standing("junior"), cs("A 1")] }, graduate],
    };
    expect(met(own, [checked])).toBe(true);
    expect(met(own.args[0] as never, [checked, "listing:A 1"])).toBe(true);
  });

  it("keeps a credit condition's count", () => {
    expect(
      requirementFromTree({ type: "credits", count: 9, subject: "ENGL" }, keys),
    ).toMatchObject({ condition: { count: 9 } });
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
      key: "course:hcmz",
      requirement: { kind: "understood", without: "never" },
    });
    expect(guideCitation(view?.guide)).toEqual({
      academicYear: "2026-27",
      archiveUrl:
        "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
      page: 816,
    });
  });

  it("shows a partly read requirement as the Guide's words", () => {
    const view = prerequisitesViewFromWire(page(Coverage.PARTIAL, cs400));
    expect(view?.requirement).toEqual({ kind: "unclear" });
  });

  it("says none only on the Guide's word, never when the words are missing", () => {
    const view = prerequisitesViewFromWire(page(Coverage.NONE, undefined));
    expect(view?.requirement).toEqual({ kind: "none" });
    const silent = page(Coverage.NONE, undefined);
    if (silent.requisites !== undefined) {
      silent.requisites.text = "";
    }
    expect(prerequisitesViewFromWire(silent)?.requirement).toEqual({
      kind: "unknown",
    });
    silent.requisites = undefined;
    expect(prerequisitesViewFromWire(silent)).toMatchObject({
      requirement: { kind: "unknown" },
      guide: undefined,
    });
  });

  it.each([
    "Not open to graduate students",
    "students may not be enrolled in ENGL 110",
    "students required to take ESL 118 must complete it first",
    "no concurrent enrollment with MATH 96",
  ])("shows %j as a note, never as something to check", (words) => {
    const kept = view(
      Coverage.FULL,
      words,
      and(course("A 1"), audience(words)),
    );
    expect(kept.restrictions).toEqual([words]);
    expect(kept.requirement).toMatchObject({
      kind: "understood",
      tree: { kind: "course", listing: "A 1" },
    });
  });

  it("names no course from an unread text, which may name a placement or the course itself", () => {
    // SPANISH 226's shape, whose listings the API sends no cards for.
    const unread = view(
      Coverage.UNPARSED,
      "SPANISH 204 or placement into PSYCH 403 or SPANISH 311",
      {
        type: "unparsed",
        text: "x",
        mentions: ["SPANISH 204", "PSYCH 403", "SPANISH 311"],
      },
    );
    expect(unread.requirement).toEqual({ kind: "unclear" });
    expect(nextRequisites(unread)).toEqual({ rows: [], missing: [] });
    const partly = view(
      Coverage.PARTIAL,
      "PSYCH 202, or something else",
      or(course("PSYCH 202"), { type: "unparsed", text: "x" }),
    );
    expect(nextRequisites(partly)).toEqual({ rows: [], missing: [] });
  });

  it.each([
    ["Not open to students with credit for X 1 and 2", true],
    ["Not open to students with credit for X 1 or 2", false],
    ["Not open to students with credit for X 1. Sophomore and up", false],
  ])("quotes %j rather than read it as either course: %s", (words, quoted) => {
    const read = view(Coverage.FULL, `A 1. ${words}`, course("A 1"), {
      exclusions: ["X 1"],
    });
    expect(read.restrictions).toEqual(quoted ? [words] : []);
    expect(read.exclusions).toHaveLength(quoted ? 0 : 1);
  });

  it("quotes an exclusion once when the tree holds its words too", () => {
    const words = "Not open to students with credit for X 1 prior to fall 2024";
    const read = view(
      Coverage.FULL,
      `A 1. ${words}.`,
      and(course("A 1"), audience(words)),
    );
    expect(read.restrictions).toEqual([`${words}.`]);
  });

  it("keeps the Guide's words for a later course it can't sum up", () => {
    const own = course("PSYCH 403");
    const text = "PSYCH 403 and two courses";
    const later = (row: Omit<LaterFixture, "listing">) =>
      view(Coverage.NONE, "None", undefined, {
        later: [{ listing: "L 1", text, ...row }],
      }).later[0]?.requirement;
    const words = { kind: "words", text };
    expect(later({ tree: own })?.kind).toBe("understood");
    // Unread, partly read, or without the page's course.
    expect(later({})).toEqual(words);
    expect(later({ tree: own, coverage: Coverage.PARTIAL })).toEqual(words);
    expect(later({ tree: course("Z 9") })).toEqual(words);
    // A grade, a course that counted before some semester, a restriction,
    // and an exclusion, for good or for a while.
    expect(later({ tree: { ...own, min_grade: "C" } })).toEqual(words);
    expect(later({ tree: { ...own, before_term: "Fall 2024" } })).toEqual(
      words,
    );
    expect(
      later({ tree: and(own, audience("Not open to graduate students")) }),
    ).toEqual(words);
    expect(later({ tree: own, exclusions: ["X 1"] })).toEqual(words);
    const limited =
      "PSYCH 403. Not open to students with credit for X 1 prior to fall 2024.";
    expect(later({ tree: own, text: limited, exclusions: ["X 1"] })).toEqual({
      kind: "words",
      text: limited,
    });
    // An API that doesn't send the words: said so, never "none".
    expect(later({ text: "" })).toEqual({ kind: "words", text: undefined });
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
        gatedFirstCourses: [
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
    // An api-v2 without the field, or a subject with no language.
    expect(view.laterSemesters).toBe(false);
  });

  it("knows when a listed language goes on in later semesters", () => {
    const view = whereToStartFromWire(
      create(ShowSubjectPageResponseSchema, {
        firstCourses: [{ ...math221, requisitesText: "None" }],
        hasLaterLanguageSemesters: true,
      }),
    );
    expect(view.laterSemesters).toBe(true);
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
