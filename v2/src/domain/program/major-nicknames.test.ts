import { describe, expect, it } from "vitest";
import type { Subject } from "../course/course.ts";
import { catalogNotes } from "./catalog-notes.ts";
import { majorNicknames } from "./major-nicknames.ts";

const subject = (
  code: string,
  name: string,
  abbreviation: string,
): Subject => ({
  code,
  name,
  abbreviation,
  graded: 0,
  averageGraded: 0,
  gpa: undefined,
});
const subjects = [
  subject("266", "Computer Sciences", "COMP SCI"),
  subject("292", "Economics", "ECON"),
  subject("106", "Agricultural and Applied Economics", "A A E"),
  subject("448", "Geological Engineering", "G L E"),
  subject("346", "Electrical and Computer Engineering", "E C E"),
];
const nicknames = (name: string, school = "") =>
  majorNicknames(
    {
      slug: "x",
      name,
      degree: "BS",
      school,
      page: undefined,
      notes: catalogNotes("", ""),
    },
    subjects,
  );

describe("majorNicknames", () => {
  it("is the abbreviation of the subject of exactly the major's name", () => {
    expect(nicknames("Computer Sciences, BS")).toEqual(["COMP SCI"]);
    expect(nicknames("Economics, BS")).toEqual(["ECON"]);
  });

  it("is the only subject whose name has all the major's words", () => {
    expect(nicknames("Electrical Engineering, BS")).toEqual(["E C E"]);
    expect(nicknames("Engineering, BS")).toEqual([]);
    expect(nicknames("Dance, BS")).toEqual([]);
  });

  it("adds the school's short names", () => {
    expect(nicknames("Dance, BS", "College of Letters & Science")).toEqual([
      "L&S",
      "Letters and Science",
    ]);
  });
});
