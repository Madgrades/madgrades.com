import { create } from "@bufbuild/protobuf";
import { CourseSchema } from "../../gen/madgrades/v2/course_pb.ts";
import { CoursePageCourseSchema } from "../../gen/madgrades/v2/course_page_pb.ts";
import {
  coursePageCourseFromWire,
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
      termSources: [sampleWireSource],
    });
    expect(fromCourse?.view.termSources).toEqual([sampleWireSource]);

    const fromFallback = coursePageCourseFromWire(baseCourse, [
      sampleWireSource,
    ]);
    expect(fromFallback?.view.termSources).toEqual([sampleWireSource]);
  });
});
