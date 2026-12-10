import { describe, expect, it } from "vitest";
import {
  choiceParam,
  courseRefParam,
  instructorId,
  instructorsParam,
  listParam,
  maxFilterItems,
  maxPage,
  pageParam,
  queryString,
  safeReturnPath,
  subjectCode,
  subjectsParam,
} from "./url-params.ts";

describe("listParam", () => {
  it("reads v1's qs arrays and repeated keys", () => {
    expect(
      listParam(
        new URLSearchParams("subjects[0]=266&subjects[1]=600"),
        "subjects",
      ),
    ).toEqual(["266", "600"]);
    expect(
      listParam(new URLSearchParams("subjects[]=266"), "subjects"),
    ).toEqual(["266"]);
    expect(
      listParam(
        new URLSearchParams("subjects=1&subjects=2&subjects=1"),
        "subjects",
      ),
    ).toEqual(["1", "2"]);
  });
});

describe("pageParam and choiceParam", () => {
  it("falls back on bad input", () => {
    expect(pageParam(new URLSearchParams("page=3"))).toBe(3);
    expect(pageParam(new URLSearchParams("page=-1"))).toBe(1);
    expect(pageParam(new URLSearchParams("page=x"))).toBe(1);
    expect(pageParam(new URLSearchParams("page=999999"))).toBe(maxPage);
    expect(
      choiceParam(new URLSearchParams("order=DESC"), "order", ["asc", "desc"]),
    ).toBe("desc");
    expect(
      choiceParam(new URLSearchParams("order=up"), "order", ["asc", "desc"]),
    ).toBeUndefined();
  });
});

describe("queryString", () => {
  it("drops empty values and repeats arrays", () => {
    expect(
      queryString({
        query: "cs",
        page: 2,
        subjects: ["1", "2"],
        sort: undefined,
      }),
    ).toBe("?query=cs&page=2&subjects=1&subjects=2");
    expect(queryString({ query: "" })).toBe("");
  });
});

describe("instructorId and instructorsParam", () => {
  it("pads v1's IDs to the API's ten digits", () => {
    expect(instructorId("5022570")).toBe("0005022570");
    expect(instructorId("0005022570")).toBe("0005022570");
    expect(instructorId("309711")).toBe("0000309711");
  });

  it("reads anything else as no instructor", () => {
    expect(instructorId("")).toBeUndefined();
    expect(instructorId("0")).toBeUndefined();
    expect(instructorId("0000000000")).toBeUndefined();
    expect(instructorId("12345678901")).toBeUndefined();
    expect(instructorId("12a")).toBeUndefined();
    expect(instructorId("-5")).toBeUndefined();
  });

  it("drops duplicates once padded", () => {
    expect(
      instructorsParam(
        new URLSearchParams(
          "instructors[0]=309711&instructors[1]=0000309711&instructors[2]=x",
        ),
        "instructors",
      ),
    ).toEqual(["0000309711"]);
  });

  it("caps instructor filters to maxFilterItems", () => {
    const params = new URLSearchParams();
    for (let i = 1; i <= maxFilterItems + 10; i++) {
      params.append("instructors", String(i));
    }
    expect(instructorsParam(params, "instructors")).toHaveLength(
      maxFilterItems,
    );
  });
});

describe("subjectCode and subjectsParam", () => {
  it("accepts registrar subject codes and rejects malformed values", () => {
    expect(subjectCode("266")).toBe("266");
    expect(subjectCode(" 600 ")).toBe("600");
    expect(subjectCode("../etc")).toBeUndefined();
    expect(subjectCode("a".repeat(21))).toBeUndefined();
    expect(subjectCode("")).toBeUndefined();
  });

  it("filters invalid codes, deduplicates, and caps to maxFilterItems", () => {
    const params = new URLSearchParams("subjects=266&subjects=../bad&subjects=266");
    for (let i = 1; i <= maxFilterItems + 5; i++) {
      params.append("subjects", String(100 + i));
    }
    const parsed = subjectsParam(params);
    expect(parsed).toHaveLength(maxFilterItems);
    expect(parsed[0]).toBe("266");
    expect(parsed).not.toContain("../bad");
  });
});

describe("courseRefParam", () => {
  it("accepts course codes and UUIDs and rejects paths or arbitrary strings", () => {
    expect(courseRefParam("GXSJ")).toBe("gxsj");
    expect(courseRefParam("c9")).toBe("c9");
    expect(courseRefParam("550e8400-e29b-41d4-a716-446655440000")).toBe(
      "550e8400-e29b-41d4-a716-446655440000",
    );
    expect(courseRefParam("../other")).toBeUndefined();
    expect(courseRefParam("a/b")).toBeUndefined();
    expect(courseRefParam("a".repeat(65))).toBeUndefined();
    expect(courseRefParam("")).toBeUndefined();
    expect(courseRefParam(null)).toBeUndefined();
  });
});

describe("safeReturnPath", () => {
  it("keeps same-site paths and query strings", () => {
    expect(safeReturnPath("/courses/gxsj?termCode=1252")).toBe(
      "/courses/gxsj?termCode=1252",
    );
    expect(safeReturnPath("/search?query=math#top")).toBe("/search?query=math");
  });

  it("rejects protocol-relative, backslash, control-char, and malformed paths", () => {
    expect(safeReturnPath("https://evil.example/")).toBe("/");
    expect(safeReturnPath("//evil.example/x")).toBe("/");
    expect(safeReturnPath("///evil.example/x")).toBe("/");
    expect(safeReturnPath("/\\evil.example")).toBe("/");
    expect(safeReturnPath("/\n/evil.example")).toBe("/");
    expect(safeReturnPath("/\t/evil.example")).toBe("/");
    expect(safeReturnPath("//[")).toBe("/");
    expect(safeReturnPath(null)).toBe("/");
  });
});
