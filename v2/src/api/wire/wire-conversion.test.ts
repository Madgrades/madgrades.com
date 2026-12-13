import { create } from "@bufbuild/protobuf";
import {
  CourseOfferingSchema,
  CourseSchema,
} from "../../gen/madgrades/v2/course_pb.ts";
import {
  CatalogDesignationsSchema,
  CatalogDesignations_DesignationSchema,
  CoursePageCourseSchema,
  EnrollmentRankSchema,
  TermSourceSchema,
} from "../../gen/madgrades/v2/course_page_pb.ts";
import {
  CourseGradesSchema,
  CourseOfferingGradeTotalSchema,
  GradeDistributionSchema,
  InstructorGradesSchema,
  SectionGradesSchema,
} from "../../gen/madgrades/v2/grades_pb.ts";
import {
  ExploreRowSchema,
  ShowExplorePageResponseSchema,
} from "../../gen/madgrades/v2/explore_page_pb.ts";
import { InstructorSchema } from "../../gen/madgrades/v2/instructor_pb.ts";
import {
  CourseDesignationSchema,
  SearchPageCourseSchema,
  SearchPageInstructorSchema,
  ShowSearchPageResponseSchema,
  SuggestResponseSchema,
} from "../../gen/madgrades/v2/search_page_pb.ts";
import { SubjectSchema } from "../../gen/madgrades/v2/subject_pb.ts";
import { TermSchema, Term_Season } from "../../gen/madgrades/v2/term_pb.ts";
import {
  courseGradesFromWire,
  coursePageCourseFromWire,
  exploreViewFromWire,
  instructorFromWire,
  instructorOfferingsFromWire,
  nonLetterFromWire,
  offeringEnrollmentFromWire,
  searchViewFromWire,
  subjectFromWire,
  suggestFromWire,
  termSourcesFromWire,
  type WireTermSource,
} from "./wire-conversion.ts";

const sampleWireSource: WireTermSource = {
  termCode: 1264,
  pdfPageStart: 110,
  pdfPageEnd: 111,
  cleanCsvLineStart: 421,
  cleanCsvLineEnd: 424,
  rawCsvLineStart: 812,
  rawCsvLineEnd: 815,
  pdfUrl:
    "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1264-grades.pdf#page=110",
  cleanCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv#L421-L424",
  rawCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1264-PDGR.csv#L812-L815",
};

describe("termSourcesFromWire", () => {
  it("defaults to an empty array when absent", () => {
    expect(termSourcesFromWire(undefined)).toEqual([]);
    expect(termSourcesFromWire([])).toEqual([]);
  });

  it("maps valid wire entries and drops invalid term codes", () => {
    const result = termSourcesFromWire([
      sampleWireSource,
      { ...sampleWireSource, termCode: 0 },
    ]);
    expect(result).toEqual([sampleWireSource]);
  });
});

describe("coursePageCourseFromWire termSources", () => {
  const baseCourse = create(CoursePageCourseSchema, {
    course: create(CourseSchema, {
      name: "courses/gxsj",
      code: "gxsj",
      number: "577",
      title: "Introduction to Algorithms",
      subjects: ["subjects/266"],
    }),
  });

  it("defaults termSources to empty when not present on the wire message", () => {
    const parsed = coursePageCourseFromWire(baseCourse);
    expect(parsed?.view.termSources).toEqual([]);
  });

  it("reads termSources from the course message or response fallback", () => {
    const fromCourse = coursePageCourseFromWire({
      ...baseCourse,
      termSources: [create(TermSourceSchema, sampleWireSource)],
    });
    expect(fromCourse?.view.termSources).toEqual([sampleWireSource]);

    const fromFallback = coursePageCourseFromWire(baseCourse, [
      sampleWireSource,
    ]);
    expect(fromFallback?.view.termSources).toEqual([sampleWireSource]);
  });

  it("reads where each term's enrollment comes from, empty when absent", () => {
    expect(
      coursePageCourseFromWire(baseCourse)?.view.enrollmentSources,
    ).toEqual([]);
    const parsed = coursePageCourseFromWire({
      ...baseCourse,
      enrollmentSources: [create(TermSourceSchema, sampleWireSource)],
    });
    expect(parsed?.view.enrollmentSources).toEqual([sampleWireSource]);
    // Grade sources stay their own.
    expect(parsed?.view.termSources).toEqual([]);
  });
});

describe("coursePageCourseFromWire course tags", () => {
  const baseCourse = create(CoursePageCourseSchema, {
    course: create(CourseSchema, {
      name: "courses/ngri",
      code: "ngri",
      number: "202",
      title: "Introduction to Psychology",
      subjects: ["subjects/920"],
    }),
  });

  it("leaves both out when the API sends neither", () => {
    const parsed = coursePageCourseFromWire(baseCourse);
    expect(parsed?.view.enrollmentRank).toBeUndefined();
    expect(parsed?.view.designations).toBeUndefined();
  });

  it("reads the enrollment rank and the Course Designation line", () => {
    const parsed = coursePageCourseFromWire({
      ...baseCourse,
      enrollmentRank: create(EnrollmentRankSchema, {
        rank: 4,
        students: 2394,
        academicYear: "2025-26",
        url: "https://uwmadison.box.com/s/example",
        archiveUrl: "https://github.com/example",
      }),
      designations: create(CatalogDesignationsSchema, {
        catalogCode: "PSYCH 202",
        academicYear: "2026-27",
        url: "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
        archiveUrl: "https://github.com/example/courses.pdf",
        page: 811,
        designations: [
          create(CatalogDesignations_DesignationSchema, {
            category: "Breadth",
            value: "Social Science",
            slug: "breadth/social-science",
          }),
          create(CatalogDesignations_DesignationSchema, {
            category: "Honors",
            value: "Honors Optional (%)",
            someSections: true,
          }),
        ],
      }),
    });
    expect(parsed?.view.enrollmentRank).toEqual({
      rank: 4,
      students: 2394,
      academicYear: "2025-26",
      url: "https://uwmadison.box.com/s/example",
      archiveUrl: "https://github.com/example",
    });
    expect(parsed?.view.designations).toEqual({
      catalogCode: "PSYCH 202",
      academicYear: "2026-27",
      url: "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
      archiveUrl: "https://github.com/example/courses.pdf",
      page: 811,
      designations: [
        {
          category: "Breadth",
          value: "Social Science",
          someSections: false,
          slug: "breadth/social-science",
        },
        // An API without slugs yet: no list to link.
        {
          category: "Honors",
          value: "Honors Optional (%)",
          someSections: true,
          slug: undefined,
        },
      ],
    });
  });
});

describe("suggestFromWire", () => {
  it("converts courses, subjects, and instructors from SuggestResponse", () => {
    const response = create(SuggestResponseSchema, {
      courses: [
        create(SearchPageCourseSchema, {
          course: "courses/641b1ff9-9047-3bfe-ada1-1cb95eb9c07a",
          code: "gxsj",
          title: "Introduction to Algorithms",
          codes: ["COMP SCI 577"],
          recentGradedPerYear: 1100,
        }),
      ],
      subjects: [
        create(SubjectSchema, {
          name: "subjects/266",
          displayName: "Computer Sciences",
          abbreviation: "COMP SCI",
        }),
      ],
      instructors: [
        create(SearchPageInstructorSchema, {
          instructor: "instructors/0006043085",
          code: "vzghw",
          displayName: "MARC RENAULT",
        }),
      ],
    });

    const result = suggestFromWire(response);
    expect(result.courses).toHaveLength(1);
    expect(result.courses[0]?.code).toBe("gxsj");
    expect(result.courses[0]?.number).toBe("577");
    expect(result.courses[0]?.codes).toEqual(["COMP SCI 577"]);
    expect(result.subjects).toHaveLength(1);
    expect(result.subjects[0]?.code).toBe("266");
    expect(result.subjects[0]?.abbreviation).toBe("COMP SCI");
    expect(result.instructors).toHaveLength(1);
    expect(result.instructors[0]?.id).toBe("0006043085");
    expect(result.instructors[0]?.code).toBe("vzghw");
    expect(result.instructors[0]?.name).toBe("MARC RENAULT");
    expect(result.designations).toEqual([]);
  });

  it("converts the catalog designation lists the words name", () => {
    const result = suggestFromWire(
      create(SuggestResponseSchema, {
        designations: [
          create(CourseDesignationSchema, {
            slug: "core-gened/mathematics-and-quantitative-reasoning",
            category: "Core GenEd",
            value: "Mathematics & Quantitative Reasoning",
            courseCount: 2,
          }),
        ],
      }),
    );
    expect(result.designations).toEqual([
      {
        slug: "core-gened/mathematics-and-quantitative-reasoning",
        category: "Core GenEd",
        value: "Mathematics & Quantitative Reasoning",
        courseCount: 2,
      },
    ]);
  });
});

describe("exact matches from the wire", () => {
  const card = (code: string, exactMatch: boolean) =>
    create(SearchPageCourseSchema, {
      course: `courses/${code}-id`,
      code,
      title: code,
      codes: [code],
      exactMatch,
    });

  it("keeps a search page's exact matches apart from its other courses", () => {
    const view = searchViewFromWire(
      create(ShowSearchPageResponseSchema, {
        exactMatches: [card("BIOLOGY 130", true)],
        courses: [card("COMP BIO 501", false)],
        totalCount: 855,
        pageCount: 35,
      }),
    );
    expect(view.exactMatches.map((c) => c.code)).toEqual(["BIOLOGY 130"]);
    expect(view.courses.map((c) => c.code)).toEqual(["COMP BIO 501"]);
    expect(view.total).toBe(855);
  });

  it("names the catalog designations a search asked for, in its order", () => {
    const view = searchViewFromWire(
      create(ShowSearchPageResponseSchema, {
        totalCount: 8,
        pageCount: 1,
        designations: [
          create(CourseDesignationSchema, {
            slug: "core-gened/social-and-behavioral-science",
            category: "Core GenEd",
            value: "Social & Behavioral Science",
            courseCount: 691,
          }),
          create(CourseDesignationSchema, {
            slug: "level/elementary",
            category: "Level",
            value: "Elementary",
            courseCount: 2400,
          }),
        ],
      }),
    );
    expect(view.designations).toEqual([
      {
        slug: "core-gened/social-and-behavioral-science",
        category: "Core GenEd",
        value: "Social & Behavioral Science",
        courseCount: 691,
      },
      {
        slug: "level/elementary",
        category: "Level",
        value: "Elementary",
        courseCount: 2400,
      },
    ]);
    expect(
      searchViewFromWire(create(ShowSearchPageResponseSchema, {})).designations,
    ).toEqual([]);
  });

  it("keeps a course's grades in the searched term only when there is one", () => {
    const view = searchViewFromWire(
      create(ShowSearchPageResponseSchema, {
        courses: [
          { ...card("COMP SCI 300", false), termGraded: 1412 },
          { ...card("COMP SCI 400", false), termGraded: 0 },
          card("COMP SCI 577", false),
        ],
      }),
    );
    expect(view.courses.map((c) => c.termGraded)).toEqual([1412, 0, undefined]);
  });

  it("flags the suggestions a subject and number name", () => {
    const result = suggestFromWire(
      create(SuggestResponseSchema, {
        courses: [card("BIOLOGY 130", true), card("COMP BIO 501", false)],
      }),
    );
    expect(result.courses.map((c) => c.exactMatch)).toEqual([true, false]);
  });
});

describe("subjectFromWire", () => {
  it("falls back to abbreviation or Subject code when displayName is blank", () => {
    const retired = subjectFromWire(
      create(SubjectSchema, {
        name: "subjects/124",
        displayName: "   ",
        abbreviation: "AG LIB",
      }),
    );
    expect(retired.name).toBe("AG LIB");

    const nameless = subjectFromWire(
      create(SubjectSchema, {
        name: "subjects/999",
        displayName: "",
        abbreviation: "",
      }),
    );
    expect(nameless.name).toBe("Subject 999");
  });
});

describe("nonLetterFromWire", () => {
  it("extracts non-letter counts from GradeDistribution and preserves them on course and instructor grades", () => {
    const dist = create(GradeDistributionSchema, {
      aCount: 10,
      sCount: 25,
      uCount: 2,
      pCount: 14,
      iCount: 3,
      nwCount: 1,
      nrCount: 4,
      otherCount: 1,
    });
    expect(nonLetterFromWire(undefined)).toEqual({ kind: "none" });
    expect(nonLetterFromWire(dist)).toEqual({
      kind: "some",
      counts: {
        S: 25,
        U: 2,
        CR: 0,
        N: 0,
        P: 14,
        I: 3,
        NW: 1,
        NR: 4,
        Other: 1,
      },
    });

    const courseGrades = courseGradesFromWire(
      create(CourseGradesSchema, {
        distribution: dist,
        courseOfferings: [
          create(CourseOfferingGradeTotalSchema, {
            term: "terms/1252",
            distribution: dist,
            sections: [
              create(SectionGradesSchema, {
                section: "001",
                instructors: ["instructors/001"],
                distribution: dist,
              }),
            ],
          }),
        ],
      }),
    );
    expect(courseGrades.totalNonLetter?.kind).toBe("some");
    expect(courseGrades.offerings[0]?.nonLetter?.kind).toBe("some");
    expect(courseGrades.offerings[0]?.sections[0]?.nonLetter?.kind).toBe(
      "some",
    );

    const instructorOfferings = instructorOfferingsFromWire(
      create(InstructorGradesSchema, {
        courseOfferings: [
          create(CourseOfferingGradeTotalSchema, {
            courseOffering: "courses/c1/offerings/o1",
            term: "terms/1252",
            distribution: dist,
          }),
        ],
      }),
    );
    expect(instructorOfferings[0]?.nonLetter?.kind).toBe("some");
  });
});

describe("instructorFromWire", () => {
  it("decodes cumulative grades when present and leaves grades undefined when absent", () => {
    const withGrades = instructorFromWire(
      create(InstructorSchema, {
        name: "instructors/0006043085",
        code: "vzghw",
        displayName: "MARC RENAULT",
        graded: 50,
        gradeReports: 2,
        gpa: 3.2,
        grades: create(GradeDistributionSchema, {
          aCount: 20,
          abCount: 10,
          bCount: 10,
          bcCount: 5,
          cCount: 3,
          dCount: 1,
          fCount: 1,
        }),
      }),
    );
    expect(withGrades.grades).toEqual({
      kind: "graded",
      counts: {
        A: 20,
        AB: 10,
        B: 10,
        BC: 5,
        C: 3,
        D: 1,
        F: 1,
      },
    });

    const withoutGrades = instructorFromWire(
      create(InstructorSchema, {
        name: "instructors/0006043086",
        code: "abcde",
        displayName: "LEGACY API",
        graded: 10,
        gradeReports: 1,
      }),
    );
    expect(withoutGrades.grades).toBeUndefined();
  });
});

describe("offeringEnrollmentFromWire", () => {
  it("keeps each section's component and enrollment, unset as undefined", () => {
    const offering = create(CourseOfferingSchema, {
      term: "terms/1252",
      sections: [
        { component: "LEC", number: "001", enrollment: 240 },
        { component: "DIS", number: "301" },
      ],
    });
    expect(offeringEnrollmentFromWire(offering)).toEqual({
      termCode: 1252,
      sections: [
        { component: "LEC", enrollment: 240 },
        { component: "DIS", enrollment: undefined },
      ],
    });
  });

  it("skips an offering without a term", () => {
    expect(
      offeringEnrollmentFromWire(create(CourseOfferingSchema, { term: "" })),
    ).toBeUndefined();
  });
});

describe("exploreViewFromWire", () => {
  const fall2025 = create(TermSchema, {
    name: "terms/1262",
    displayName: "Fall 2025",
    season: Term_Season.FALL,
    year: 2025,
  });

  it("gives instructor and subject rows their course count and last term, and no course cues", () => {
    const view = exploreViewFromWire(
      create(ShowExplorePageResponseSchema, {
        rows: [
          create(ExploreRowSchema, {
            resource: "instructors/0006043085",
            displayName: "MARC RENAULT",
            courseCount: 7,
            lastTerm: fall2025,
          }),
        ],
        pageCount: 1,
      }),
    );
    expect(view.rows[0]).toMatchObject({
      courseCount: 7,
      lastTerm: { code: 1262, label: "Fall 2025" },
      cues: undefined,
    });
  });

  it("keeps a course row's last term in its cues", () => {
    const view = exploreViewFromWire(
      create(ShowExplorePageResponseSchema, {
        rows: [
          create(ExploreRowSchema, {
            resource: "courses/c1",
            displayName: "Algorithms",
            codes: ["COMP SCI 577"],
            lastTerm: fall2025,
          }),
        ],
        pageCount: 1,
      }),
    );
    expect(view.rows[0]?.lastTerm).toBeUndefined();
    expect(view.rows[0]?.cues).toBeDefined();
  });
});
