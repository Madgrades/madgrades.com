import { describe, expect, it } from "vitest";
import {
  courseIdFromSegment,
  movedCourseUrl,
  selectionFromUrl,
  type CoursePageData,
} from "./load-course.ts";

const moved = (id: string): CoursePageData => ({ kind: "moved", id });
const notFound: CoursePageData = { kind: "not-found" };

describe("selectionFromUrl", () => {
  it("pads v1's instructor IDs", () => {
    expect(
      selectionFromUrl(
        new URLSearchParams("instructorId=6578410&termCode=1172"),
      ),
    ).toEqual({ instructorId: "0006578410", termCode: 1172 });
    expect(
      selectionFromUrl(
        new URLSearchParams("course2InstructorId=309711"),
        "course2",
      ).instructorId,
    ).toBe("0000309711");
  });

  it("reads v1's 0 and bad values as no choice", () => {
    expect(
      selectionFromUrl(new URLSearchParams("instructorId=0&termCode=0")),
    ).toEqual({ instructorId: undefined, termCode: undefined });
    expect(
      selectionFromUrl(new URLSearchParams("instructorId=abc&termCode=x")),
    ).toEqual({ instructorId: undefined, termCode: undefined });
  });
});

const calculus = "6a44f01b-2a3a-31c2-913d-2aa593d3a352";

describe("courseIdFromSegment", () => {
  it("keeps a bare ID or anything that isn't one", () => {
    expect(courseIdFromSegment(calculus)).toBe(calculus);
    expect(courseIdFromSegment("not-a-course")).toBe("not-a-course");
    expect(courseIdFromSegment(calculus.slice(0, 30))).toBe(
      calculus.slice(0, 30),
    );
  });

  it("drops text stuck to the ID", () => {
    expect(courseIdFromSegment(`${calculus} Hey ever since the pandemic`)).toBe(
      calculus,
    );
    expect(courseIdFromSegment(`${calculus}%20%20According`)).toBe(calculus);
    expect(courseIdFromSegment(`${calculus}).`)).toBe(calculus);
    expect(courseIdFromSegment(`${calculus}abc`)).toBe(calculus);
  });
});

describe("movedCourseUrl", () => {
  it("drops text stuck to the ID, keeping the query", () => {
    expect(
      movedCourseUrl(`${calculus} Hey`, "?termCode=1172", notFound, undefined),
    ).toBe(`/courses/${calculus}?termCode=1172`);
    expect(movedCourseUrl(`${calculus}.`, "", moved("new"), undefined)).toBe(
      "/courses/new",
    );
  });

  it("stays put when neither course moved", () => {
    expect(movedCourseUrl("a", "?compareWith=b", notFound, undefined)).toBe(
      undefined,
    );
  });

  it("keeps the query when only the first course moved", () => {
    expect(
      movedCourseUrl(
        "old",
        "?instructorId=1&compareWith=b",
        moved("new"),
        notFound,
      ),
    ).toBe("/courses/new?instructorId=1&compareWith=b");
  });

  it("swaps in the compared course's new ID, keeping other parameters", () => {
    expect(
      movedCourseUrl(
        "a",
        "?compareWith=old2&termCode=0",
        notFound,
        moved("new2"),
      ),
    ).toBe("/courses/a?compareWith=new2&termCode=0");
    expect(
      movedCourseUrl("old", "?compareWith=old2", moved("new"), moved("new2")),
    ).toBe("/courses/new?compareWith=new2");
  });
});
