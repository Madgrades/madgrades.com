import { describe, expect, it } from "vitest";
import {
  choiceParam,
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
