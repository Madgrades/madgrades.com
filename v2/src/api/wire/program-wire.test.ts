import { create } from "@bufbuild/protobuf";
import { TermSchema, Term_Season } from "../../gen/madgrades/v2/term_pb.ts";
import { describe, expect, it } from "vitest";
import { catalogNotes } from "../../domain/program/catalog-notes.ts";
import { PrerequisiteCourseSchema } from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import { CourseSchema } from "../../gen/madgrades/v2/course_pb.ts";
import { ShowProgramPageResponseSchema } from "../../gen/madgrades/v2/program_page_pb.ts";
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

const edition = "guide-catalog:ay:2026-27:2";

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
    // Its page still names it and links the Guide.
    const unfound = { ...program, name: "programs/x-bs", found: false };
    const matches = majorMatchesFromWire(
      create(SearchPageProgramsSchema, {
        programs: [program, certificate, unfound],
        lead: true,
      }),
    );
    expect(matches?.majors.map((major) => major.slug)).toEqual([
      "computer-sciences-bs",
      "x-bs",
    ]);
    expect(matches?.lead).toBe(true);
  });

  it("puts majors that are closing after the others, and still leads", () => {
    const at = (slug: string) => ({
      ...program,
      name: `programs/${slug}`,
      source: create(CatalogSourceSchema, { edition }),
    });
    const matches = majorMatchesFromWire(
      create(SearchPageProgramsSchema, {
        programs: [at("animal-sciences-bs"), at("genetics-bs")],
        lead: true,
      }),
    );
    expect(matches?.majors.map((major) => major.slug)).toEqual([
      "genetics-bs",
      "animal-sciences-bs",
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
      notes: catalogNotes("", "computer-sciences-bs"),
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

  it("reads each group's rule, lines, ranges and courses", () => {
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
            lastTerm: create(TermSchema, {
              name: "terms/1164",
              season: Term_Season.SPRING,
              year: 2016,
            }),
          }),
          create(PrerequisiteCourseSchema, { listing: "COMP SCI 400" }),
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
        ownCredits: false,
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
      archiveUrl: "https://example.com/archive/undergrad.pdf",
      page: 757,
    });
    expect(view?.courses.get("COMP SCI 300")?.course?.id).toBe("abc");
    expect(view?.courses.get("COMP SCI 300")?.lastTerm).toMatchObject({
      season: "spring",
      year: 2016,
    });
    expect(view?.courses.get("COMP SCI 400")?.course).toBeUndefined();
    // An older API sends no options.
    expect(view?.options).toEqual([]);
  });

  it("reads the credits beside a group and on its own rows", () => {
    const view = majorViewFromWire(
      create(ShowProgramPageResponseSchema, {
        program: create(ProgramSchema, {
          requirementGroups: [
            create(RequirementGroupSchema, {
              creditsMin: 5,
              creditsMax: 9,
              items: [
                item("CHEM 109"),
                create(RequirementItemSchema, {
                  alternatives: [
                    create(RequirementAlternativeSchema, { creditsMin: 5 }),
                  ],
                }),
              ],
            }),
            create(RequirementGroupSchema, { creditsMin: 3 }),
            create(RequirementGroupSchema, { creditsMin: 0 }),
            create(RequirementGroupSchema, { creditsMin: 0, creditsMax: 3 }),
          ],
        }),
      }),
    );
    expect(view?.groups.map((group) => group.credits)).toEqual([
      { min: 5, max: 9 },
      { min: 3, max: 3 },
      undefined,
      { min: 0, max: 3 },
    ]);
    expect(view?.groups[0]?.lines.map((line) => line.ownCredits)).toEqual([
      false,
      true,
    ]);
  });

  it("reads the named options, and that a certificate isn't a major", () => {
    const view = majorViewFromWire(
      create(ShowProgramPageResponseSchema, {
        program: create(ProgramSchema, { kind: Program_Kind.CERTIFICATE }),
        options: [
          create(ProgramSchema, {
            name: "programs/biology-evolutionary-biology-bs",
            displayName: "Biology: Evolutionary Biology, BS",
            optionTitle: "Evolutionary Biology",
            source: create(CatalogSourceSchema, { edition, page: 590 }),
          }),
          create(ProgramSchema, { displayName: "Music: Organ" }),
        ],
      }),
    );
    expect(view?.isMajor).toBe(false);
    expect(view?.options).toMatchObject([
      { name: "Evolutionary Biology", page: 590 },
      { name: "Music: Organ", page: undefined },
    ]);
  });

  it("leaves out lists only honors students need", () => {
    const sections = (slug: string) =>
      majorViewFromWire(
        create(ShowProgramPageResponseSchema, {
          program: create(ProgramSchema, {
            name: `programs/${slug}`,
            source: create(CatalogSourceSchema, { edition, page: 70 }),
            requirementGroups: [
              create(RequirementGroupSchema, { section: "Math" }),
              create(RequirementGroupSchema, { section: "CORE" }),
            ],
          }),
        }),
      )?.groups.map((group) => group.section);
    expect(sections("biochemistry-bs-cals")).toEqual(["CORE"]);
    expect(sections("economics-bs")).toEqual(["Math", "CORE"]);
  });

  it("leaves out the next program's requirements where the data joins two", () => {
    const at = (number: number, page: number) =>
      create(RequirementGroupSchema, {
        number,
        source: create(CatalogSourceSchema, { page }),
      });
    const numbers = (slug: string) =>
      majorViewFromWire(
        create(ShowProgramPageResponseSchema, {
          program: create(ProgramSchema, {
            name: `programs/${slug}`,
            source: create(CatalogSourceSchema, { edition, page: 1228 }),
            requirementGroups: [at(1, 1229), at(2, 1234)],
          }),
        }),
      )?.groups.map((group) => group.number);
    expect(numbers("microbiology-bs-l-s")).toEqual([1]);
    expect(numbers("genetics-bs")).toEqual([1, 2]);
  });

  it("is undefined without a program", () => {
    expect(
      majorViewFromWire(create(ShowProgramPageResponseSchema, {})),
    ).toBeUndefined();
  });
});
