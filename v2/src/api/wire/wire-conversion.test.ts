import { create } from "@bufbuild/protobuf";
import { CourseSchema } from "../../gen/madgrades/v2/course_pb.ts";
import {
  CoursePageCourseSchema,
  TermSourceSchema,
} from "../../gen/madgrades/v2/course_page_pb.ts";
import {
  SearchPageCourseSchema,
  SearchPageInstructorSchema,
  SuggestResponseSchema,
} from "../../gen/madgrades/v2/search_page_pb.ts";
import { SubjectSchema } from "../../gen/madgrades/v2/subject_pb.ts";
import {
  coursePageCourseFromWire,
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
