import { describe, expect, it } from "vitest";
import type { Subject } from "../course/course.ts";
import { catalogNotes } from "./catalog-notes.ts";
import { nicknameFinder } from "./major-nicknames.ts";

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
  nicknameFinder(subjects)({
    slug: "x",
    name,
    degree: "BS",
    school,
    page: undefined,
    notes: catalogNotes("", ""),
  });

describe("nicknameFinder", () => {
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

  // The Majors page asks for every major; splitting each subject's name
  // again for each one made it seven times slower.
  it("reads the subjects once, however many majors ask", () => {
    let reads = 0;
    const counted = subjects.map((each) => ({
      ...each,
      get name() {
        reads++;
        return each.name;
      },
    }));
    const find = nicknameFinder(counted);
    const before = reads;
    find({
      slug: "x",
      name: "Electrical Engineering, BS",
      degree: "BS",
      school: "",
      page: undefined,
      notes: catalogNotes("", ""),
    });
    expect(reads).toBe(before);
  });
});
