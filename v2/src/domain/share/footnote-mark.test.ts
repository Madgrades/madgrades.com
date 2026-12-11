import { describe, expect, it } from "vitest";
import { footnoteMarks, termFootnoteMark } from "./footnote-mark.ts";

describe("footnoteMarks", () => {
  it("marks one footnote with a dagger", () => {
    expect(footnoteMarks(1)).toEqual(["†"]);
  });

  it("marks two footnotes with a dagger and a double dagger", () => {
    expect(footnoteMarks(2)).toEqual(["†", "‡"]);
  });

  it("numbers the dagger past two footnotes", () => {
    expect(footnoteMarks(4)).toEqual(["†1", "†2", "†3", "†4"]);
  });

  it("gives every footnote on a page its own mark", () => {
    for (const count of [0, 1, 2, 3, 20]) {
      const marks = footnoteMarks(count);
      expect(marks).toHaveLength(count);
      expect(new Set(marks).size).toBe(count);
      expect(marks).not.toContain(termFootnoteMark);
    }
  });
});
