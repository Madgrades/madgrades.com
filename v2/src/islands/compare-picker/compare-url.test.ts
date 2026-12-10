import { describe, expect, it } from "vitest";
import {
  buildCompareUrl,
  buildPickerDestinationUrl,
  buildSwapCompareUrl,
} from "./compare-url.ts";

const algos = { code: "gxsj", title: "Introduction to Algorithms" };
const linalg = {
  code: "gmup",
  title: "Elementary Matrix and Linear Algebra",
};
const calc = { code: "eyxc", title: "Calculus and Analytic Geometry 1" };

describe("compare-url", () => {
  it("builds a comparison URL preserving both courses' filters", () => {
    expect(
      buildCompareUrl(
        algos,
        linalg.code,
        { instructorId: "001", termCode: 1252 },
        { instructorId: "002", termCode: 1254 },
      ),
    ).toBe(
      "/courses/gxsj/introduction-to-algorithms?instructorId=001&termCode=1252&compareWith=gmup&course2InstructorId=002&course2TermCode=1254",
    );
  });

  it("builds add-mode URL preserving first course selection", () => {
    expect(
      buildPickerDestinationUrl({
        mode: "add",
        picked: linalg,
        firstCourse: algos,
        firstSelection: { termCode: 1252 },
      }),
    ).toBe(
      "/courses/gxsj/introduction-to-algorithms?termCode=1252&compareWith=gmup",
    );
  });

  it("replaces the first course while keeping the second course and its filters", () => {
    expect(
      buildPickerDestinationUrl({
        mode: "replace-first",
        picked: calc,
        firstCourse: algos,
        secondCode: linalg.code,
        firstSelection: { instructorId: "001", termCode: 1252 },
        secondSelection: { instructorId: "002", termCode: 1254 },
      }),
    ).toBe(
      "/courses/eyxc/calculus-and-analytic-geometry-1?compareWith=gmup&course2InstructorId=002&course2TermCode=1254",
    );
  });

  it("replaces the second course while keeping the first course and its filters", () => {
    expect(
      buildPickerDestinationUrl({
        mode: "replace-second",
        picked: calc,
        firstCourse: algos,
        secondCode: linalg.code,
        firstSelection: { instructorId: "001", termCode: 1252 },
        secondSelection: { instructorId: "002", termCode: 1254 },
      }),
    ).toBe(
      "/courses/gxsj/introduction-to-algorithms?instructorId=001&termCode=1252&compareWith=eyxc",
    );
  });

  it("swaps courses and swaps their respective filters", () => {
    expect(
      buildSwapCompareUrl(
        algos,
        linalg,
        { instructorId: "001", termCode: 1252 },
        { instructorId: "002", termCode: 1254 },
      ),
    ).toBe(
      "/courses/gmup/elementary-matrix-and-linear-algebra?instructorId=002&termCode=1254&compareWith=gxsj&course2InstructorId=001&course2TermCode=1252",
    );
  });
});
