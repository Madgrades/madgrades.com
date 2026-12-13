import { describe, expect, it } from "vitest";
import { noGrades } from "../../domain/grades/grades.ts";
import type {
  CourseCardView,
  SearchView,
} from "../../domain/listing/list-views.ts";
import { courseSuggestions } from "./course-suggestions.ts";

function card(id: string, code: string, title: string): CourseCardView {
  return {
    id,
    code: id,
    title,
    codes: [code],
    cues: {
      grades: noGrades,
      lastTerm: { code: 1272, season: "fall", year: 2026, label: "Fall 2026" },
      recentTerms: [],
      gradedPerYear: 0,
    },
  };
}

function view(
  exactMatches: readonly CourseCardView[],
  courses: readonly CourseCardView[],
): SearchView {
  return {
    exactMatches,
    courses,
    total: courses.length,
    pages: 1,
    subjects: [],
    instructors: [],
    compareCourse: undefined,
    correctedQuery: undefined,
    designations: [],
  };
}

describe("courseSuggestions", () => {
  it("puts the course a subject and number names first", () => {
    const found = courseSuggestions(
      view(
        [card("c103", "CHEM 103", "General Chemistry I")],
        [card("c104", "CHEM 104", "General Chemistry II")],
      ),
      8,
    );

    expect(found.map((c) => [c.number, c.title, c.exactMatch])).toEqual([
      ["103", "General Chemistry I", true],
      ["104", "General Chemistry II", false],
    ]);
  });

  it("keeps a search's cards when nothing is named", () => {
    const found = courseSuggestions(
      view([], [card("c202", "PSYCH 202", "Introduction to Psychology")]),
      8,
    );

    expect(found).toEqual([
      expect.objectContaining({
        id: "c202",
        number: "202",
        codes: ["PSYCH 202"],
        lastTermLabel: "Fall 2026",
        exactMatch: false,
      }),
    ]);
  });

  it("returns at most the count asked for", () => {
    const found = courseSuggestions(
      view(
        [card("a", "MATH 222", "Calculus 2"), card("b", "MATH 222", "Calc")],
        [card("c", "MATH 221", "Calculus 1")],
      ),
      2,
    );

    expect(found.map((c) => c.id)).toEqual(["a", "b"]);
  });
});
