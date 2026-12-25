import { describe, expect, it } from "vitest";
import type { SuggestResult } from "../../domain/course/course.ts";
import { catalogNotes } from "../../domain/program/catalog-notes.ts";
import { suggestionsFor, wantedGroups } from "./labs-suggestions.ts";

const result: SuggestResult = {
  courses: [],
  subjects: [],
  instructors: [],
  designations: [
    {
      slug: "core-gened/social-and-behavioral-science",
      category: "Core GenEd",
      value: "Social & Behavioral Science",
      courseCount: 691,
    },
  ],
  designationsLead: true,
  majors: {
    majors: [
      {
        slug: "computer-sciences-bs",
        name: "Computer Sciences, BS",
        degree: "BS",
        school: "College of Letters & Science",
        page: undefined,
        notes: catalogNotes("", "computer-sciences-bs"),
      },
    ],
    lead: true,
  },
};

describe("wantedGroups", () => {
  it("follows the box's ask alone, since the answer is cached by URL", () => {
    expect(
      wantedGroups(new URLSearchParams("query=gen+ed&lists=1&majors=1")),
    ).toEqual({ designations: true, majors: true });
    expect(wantedGroups(new URLSearchParams("query=gen+ed"))).toEqual({
      designations: false,
      majors: false,
    });
    expect(wantedGroups(new URLSearchParams("lists=yes&majors=on"))).toEqual({
      designations: false,
      majors: false,
    });
  });
});

describe("suggestionsFor", () => {
  it("keeps the API's Labs groups beside the other groups when wanted", () => {
    expect(
      suggestionsFor(result, { designations: true, majors: true }),
    ).toEqual(result);
  });

  it("drops each one not wanted and keeps everything else", () => {
    expect(
      suggestionsFor(result, { designations: false, majors: true }),
    ).toEqual({ ...result, designations: [], designationsLead: false });
    expect(
      suggestionsFor(result, { designations: true, majors: false }),
    ).toEqual({ ...result, majors: undefined });
  });
});
