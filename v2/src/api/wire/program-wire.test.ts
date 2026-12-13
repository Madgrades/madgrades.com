import { create } from "@bufbuild/protobuf";
import { describe, expect, it } from "vitest";
import {
  LeadKind,
  PrerequisiteCourseSchema,
} from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import { CourseSchema } from "../../gen/madgrades/v2/course_pb.ts";
import {
  CourseLinkSchema,
  ShowProgramPageResponseSchema,
} from "../../gen/madgrades/v2/program_page_pb.ts";
import {
  CourseRangeSchema,
  Program_Kind,
  ProgramSchema,
  RequirementAlternativeSchema,
  RequirementGroupSchema,
  RequirementGroup_AllCoursesSchema,
  RequirementItemSchema,
} from "../../gen/madgrades/v2/program_pb.ts";
import {
  CatalogSourceSchema,
  CourseReferenceSchema,
} from "../../gen/madgrades/v2/requisites_pb.ts";
import { SearchPageProgramsSchema } from "../../gen/madgrades/v2/search_page_pb.ts";
import {
  majorMatchesFromWire,
  majorSummaryFromWire,
  majorViewFromWire,
} from "./program-wire.ts";

const item = (...listings: string[]) =>
  create(RequirementItemSchema, {
    alternatives: listings.map((listing) =>
      create(RequirementAlternativeSchema, {
        courses: [create(CourseReferenceSchema, { listing })],
        title: `Title of ${listing}`,
      }),
    ),
  });

const program = create(ProgramSchema, {
  name: "programs/computer-sciences-bs",
  displayName: "Computer Sciences, BS",
  kind: Program_Kind.MAJOR,
  degree: "BS",
  found: true,
  source: create(CatalogSourceSchema, {
    academicYear: "2026-27",
    url: "https://example.com/undergrad.pdf",
    archiveUrl: "https://example.com/archive/undergrad.pdf",
    page: 757,
  }),
  requirementGroups: [
    create(RequirementGroupSchema, {
      number: 1,
      section: "BASIC COMPUTER SCIENCES",
      items: [item("COMP SCI 300"), item("COMP SCI 400")],
      rule: {
        case: "allCourses",
        value: create(RequirementGroup_AllCoursesSchema, {}),
      },
    }),
    create(RequirementGroupSchema, {
      number: 2,
      label: "Complete two:",
      items: [item("COMP SCI 536", "COMP SCI 538")],
      rule: { case: "courseCount", value: 2 },
    }),
    create(RequirementGroupSchema, {
      number: 3,
      label: "Select 9 credits:",
      ranges: [
        create(CourseRangeSchema, { subject: "COMP SCI", firstNumber: 400 }),
      ],
      rule: { case: "creditCount", value: 9 },
    }),
    create(RequirementGroupSchema, { number: 4, label: "Capstone" }),
  ],
});

describe("program wire conversion", () => {
  it("keeps the majors with pages among a search's programs", () => {
    const certificate = create(ProgramSchema, {
      name: "programs/computer-sciences-certificate",
      displayName: "Computer Sciences, Certificate",
      kind: Program_Kind.CERTIFICATE,
      found: true,
    });
    const unfound = { ...program, name: "programs/x-bs", found: false };
    const matches = majorMatchesFromWire(
      create(SearchPageProgramsSchema, {
        programs: [program, certificate, unfound],
        lead: true,
      }),
    );
    expect(matches?.majors.map((major) => major.slug)).toEqual([
      "computer-sciences-bs",
    ]);
    expect(matches?.lead).toBe(true);
  });

  it("leads only when the API's first program is a major it keeps", () => {
    const certificate = create(ProgramSchema, {
      kind: Program_Kind.CERTIFICATE,
      found: true,
    });
    expect(
      majorMatchesFromWire(
        create(SearchPageProgramsSchema, {
          programs: [certificate, program],
          lead: true,
        }),
      )?.lead,
    ).toBe(false);
  });

  it("has none without majors", () => {
    expect(majorMatchesFromWire(undefined)).toBeUndefined();
    expect(
      majorMatchesFromWire(create(SearchPageProgramsSchema, { lead: true })),
    ).toBeUndefined();
  });

  it("reads a major for the list", () => {
    expect(majorSummaryFromWire(program)).toEqual({
      slug: "computer-sciences-bs",
      name: "Computer Sciences, BS",
      degree: "BS",
      school: "College of Letters & Science",
      page: 757,
    });
  });

  it("spells out the school a qualifier abbreviates, off the name", () => {
    const major = majorSummaryFromWire({
      ...program,
      displayName: "Biology, BS (CALS)",
      qualifier: "(CALS)",
    });
    expect(major.name).toBe("Biology, BS");
    expect(major.school).toBe("College of Agricultural and Life Sciences");
  });

  it("reads each group's rule, lines, ranges and the links", () => {
    const view = majorViewFromWire(
      create(ShowProgramPageResponseSchema, {
        program,
        courses: [
          create(PrerequisiteCourseSchema, {
            listing: "COMP SCI 300",
            course: create(CourseSchema, {
              name: "courses/abc",
              title: "Programming II",
            }),
          }),
          create(PrerequisiteCourseSchema, { listing: "COMP SCI 400" }),
        ],
        links: [
          create(CourseLinkSchema, {
            course: "courses/def",
            earlierCourse: "courses/abc",
            kind: LeadKind.REQUIRED,
          }),
          create(CourseLinkSchema, {
            course: "courses/x",
            earlierCourse: "courses/y",
            kind: LeadKind.UNSPECIFIED,
          }),
        ],
      }),
    );
    expect(view?.groups.map((group) => group.rule)).toEqual([
      { kind: "all" },
      { kind: "courses", count: 2 },
      { kind: "credits", count: 9 },
      { kind: "unstated" },
    ]);
    expect(view?.groups[1]?.lines).toEqual([
      {
        options: [
          { listings: ["COMP SCI 536"], title: "Title of COMP SCI 536" },
          { listings: ["COMP SCI 538"], title: "Title of COMP SCI 538" },
        ],
      },
    ]);
    expect(view?.groups[2]?.ranges).toEqual([
      { subject: "COMP SCI", first: 400, last: undefined },
    ]);
    expect(view?.citation).toEqual({
      academicYear: "2026-27",
      pdfUrl: "https://example.com/undergrad.pdf",
      archiveUrl: "https://example.com/archive/undergrad.pdf",
      page: 757,
    });
    expect(view?.courses.get("COMP SCI 300")?.course?.id).toBe("abc");
    expect(view?.courses.get("COMP SCI 400")?.course).toBeUndefined();
    expect(view?.links).toEqual([
      { courseId: "def", earlierId: "abc", kind: "required" },
    ]);
  });

  it("is undefined without a program", () => {
    expect(
      majorViewFromWire(create(ShowProgramPageResponseSchema, {})),
    ).toBeUndefined();
  });
});
