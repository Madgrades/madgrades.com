import { describe, expect, it } from "vitest";
import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Course } from "../../domain/course/course.ts";
import {
  baselineFromUrl,
  listingUrl,
  movedCourseUrl,
  parseCourseSegment,
  selectionFromUrl,
} from "./load-course.ts";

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

describe("baselineFromUrl", () => {
  it("parses subject and 5y and ignores unknown or empty values", () => {
    expect(baselineFromUrl(new URLSearchParams("baseline=subject"))).toBe(
      "subject",
    );
    expect(baselineFromUrl(new URLSearchParams("baseline=5y"))).toBe("5y");
    expect(
      baselineFromUrl(new URLSearchParams("baseline=unknown")),
    ).toBeUndefined();
    expect(baselineFromUrl(new URLSearchParams())).toBeUndefined();
  });
});

const calculus = "6a44f01b-2a3a-31c2-913d-2aa593d3a352";

describe("parseCourseSegment", () => {
  it("reads a code in any case", () => {
    expect(parseCourseSegment("ngri")).toEqual({ kind: "course", key: "ngri" });
    expect(parseCourseSegment("NGri")).toEqual({ kind: "course", key: "ngri" });
  });

  it("reads a UUID, dropping text stuck to it", () => {
    expect(parseCourseSegment(calculus)).toEqual({
      kind: "course",
      key: calculus,
    });
    for (const stuck of [" Hey ever since", "%20%20According", ").", "abc"]) {
      expect(parseCourseSegment(`${calculus}${stuck}`)).toEqual({
        kind: "course",
        key: calculus,
      });
    }
    expect(parseCourseSegment(calculus.toUpperCase())).toEqual({
      kind: "course",
      key: calculus,
    });
  });

  it("reads a listing: letters, then a number", () => {
    for (const listing of [
      "psych-202",
      "PSYCH-202",
      "comp sci 577",
      "f&w-ecol-100",
      "cs400",
    ]) {
      expect(parseCourseSegment(listing)).toEqual({ kind: "listing", listing });
    }
  });

  it("finds nothing in anything else", () => {
    for (const segment of [
      "",
      "202",
      "psych-",
      "a-b-c",
      calculus.slice(0, 30),
      "psych-202x",
    ]) {
      expect(parseCourseSegment(segment)).toEqual({ kind: "not-found" });
    }
  });
});

const psych = { code: "ngri", title: "Introduction to Psychology" };
const current = "/courses/ngri/introduction-to-psychology";

describe("movedCourseUrl", () => {
  const url = (segment: string, label = "", search = "") => ({
    segment,
    label,
    search,
  });

  it("stays at the code alone, the canonical URL", () => {
    expect(movedCourseUrl(url("ngri"), psych, undefined)).toBeUndefined();
  });

  it("stays at the code with the current label", () => {
    expect(
      movedCourseUrl(
        url("ngri", "introduction-to-psychology"),
        psych,
        undefined,
      ),
    ).toBeUndefined();
  });

  it("moves a renamed course's old label, or any other, to the current one", () => {
    for (const label of [
      "intro-to-psych",
      "Introduction-To-Psychology",
      "junk/more",
    ]) {
      expect(movedCourseUrl(url("ngri", label), psych, undefined)).toBe(
        current,
      );
    }
  });

  it("moves an old v2 or v1 UUID, keeping the query", () => {
    expect(
      movedCourseUrl(url(calculus, "", "?termCode=1172"), psych, undefined),
    ).toBe(`${current}?termCode=1172`);
    expect(movedCourseUrl(url(`${calculus} Hey`), psych, undefined)).toBe(
      current,
    );
  });

  it("moves a retired code or one in capitals", () => {
    expect(movedCourseUrl(url("qqqq"), psych, undefined)).toBe(current);
    expect(movedCourseUrl(url("NGRI"), psych, undefined)).toBe(current);
  });

  it("swaps in the compared course's current code, keeping other parameters", () => {
    expect(
      movedCourseUrl(
        url("ngri", "", `?compareWith=${calculus}&termCode=0`),
        psych,
        { code: "eyxc" },
      ),
    ).toBe(`${current}?compareWith=eyxc&termCode=0`);
    expect(
      movedCourseUrl(url("ngri", "", "?compareWith=eyxc"), psych, {
        code: "eyxc",
      }),
    ).toBeUndefined();
  });

  it("links a course without a title by its code alone", () => {
    expect(
      movedCourseUrl(url(calculus), { code: "abcd", title: "" }, undefined),
    ).toBe("/courses/abcd");
  });
});

describe("listingUrl", () => {
  const api = (found: Pick<Course, "code" | "title"> | undefined) =>
    ({
      resolveCourseListing: (listing: string) =>
        Promise.resolve(listing === "psych-202" ? found : undefined),
    }) as unknown as VisitorApi;

  it("goes to the course listed that way, keeping the query", async () => {
    expect(await listingUrl(api(psych), "psych-202", "?termCode=1252")).toBe(
      `${current}?termCode=1252`,
    );
  });

  it("searches for a listing no course has", async () => {
    expect(await listingUrl(api(psych), "psych-999", "")).toBe(
      "/search?query=psych+999",
    );
  });
});
