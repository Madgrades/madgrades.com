import { describe, expect, it } from "vitest";
import {
  choiceParam,
  instructorId,
  instructorsParam,
  listParam,
  pageParam,
  queryString,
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
});
