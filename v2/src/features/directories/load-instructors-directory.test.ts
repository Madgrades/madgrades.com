import { describe, expect, it } from "vitest";
import { termFromCode } from "../../domain/terms/term.ts";
import { gradesFromCounts } from "../../domain/grades/grades.ts";
import {
  instructorsQueryFromUrl,
  loadInstructorsDirectory,
} from "./load-instructors-directory.ts";

const sampleGrades = gradesFromCounts({
  A: 20,
  AB: 10,
  B: 10,
  BC: 5,
  C: 3,
  D: 1,
  F: 1,
});

describe("instructorsQueryFromUrl", () => {
  it("reads the sort", () => {
    expect(
      instructorsQueryFromUrl(new URLSearchParams("sort=courses")).sort,
    ).toBe("courses");
  });

  it("parses query, letter, subjects, instructors and page", () => {
    expect(
      instructorsQueryFromUrl(new URLSearchParams("letter=m&page=2")),
    ).toEqual({
      query: "",
      letter: "M",
      subjects: [],
      instructors: [],
      sort: "students",
      page: 2,
    });
    expect(
      instructorsQueryFromUrl(
        new URLSearchParams("query=renault&letter=M&subjects=266"),
      ),
    ).toEqual({
      query: "renault",
      letter: undefined,
      subjects: ["266"],
      instructors: [],
      sort: "students",
      page: 1,
    });
    expect(instructorsQueryFromUrl(new URLSearchParams("q=bonner"))).toEqual({
      query: "bonner",
      letter: undefined,
      subjects: [],
      instructors: [],
      sort: "students",
      page: 1,
    });
    expect(
      instructorsQueryFromUrl(
        new URLSearchParams("subjects=490&instructors=3024902"),
      ),
    ).toEqual({
      query: "",
      letter: undefined,
      subjects: ["490"],
      instructors: ["0003024902"],
      sort: "students",
      page: 1,
    });
  });
});

describe("loadInstructorsDirectory", () => {
  it("searches instructors by query and forwards cumulative grades", async () => {
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: () =>
          Promise.resolve([
            {
              id: "0006043085",
              code: "vzghw",
              name: "MARC RENAULT",
              graded: 6001,
              averageGraded: 166,
              gpa: 2.99,
              grades: sampleGrades,
            },
            {
              id: "0006043086",
              code: "abcde",
              name: "MARC OTHER",
              graded: 0,
              averageGraded: 0,
              gpa: undefined,
            },
          ]),
        explorePage: () => {
          throw new Error("should not call explorePage");
        },
      },
      instructorsQueryFromUrl(new URLSearchParams("query=renault")),
      "en",
    );
    expect(dir.entries).toHaveLength(2);
    expect(dir.entries[0]?.href).toBe("/instructors/vzghw/marc-renault");
    expect(dir.entries[0]?.grades).toEqual(sampleGrades);
    expect(dir.entries[1]?.grades).toBeUndefined();
    expect(dir.pages).toBe(1);
  });

  it("filters and sorts A to Z when a letter is chosen", async () => {
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: () =>
          Promise.resolve([
            {
              id: "1",
              code: "aaaa",
              name: "MIKE Z",
              graded: 500,
              averageGraded: 50,
              gpa: 3.1,
            },
            {
              id: "2",
              code: "bbbb",
              name: "MARC RENAULT",
              graded: 600,
              averageGraded: 50,
              gpa: 3.0,
              grades: sampleGrades,
            },
            {
              id: "3",
              code: "cccc",
              name: "ALAN SMITH",
              graded: 700,
              averageGraded: 50,
              gpa: 3.2,
            },
          ]),
        explorePage: () => {
          throw new Error("should not call explorePage");
        },
      },
      instructorsQueryFromUrl(new URLSearchParams("letter=M")),
      "en",
    );
    expect(dir.entries.map((e) => e.name)).toEqual(["MARC RENAULT", "MIKE Z"]);
    expect(dir.entries[0]?.grades).toEqual(sampleGrades);
    expect(dir.entries[1]?.grades).toBeUndefined();
  });

  it("matches only names starting with Z and never falls back to middle initials", async () => {
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: () =>
          Promise.resolve([
            {
              id: "1",
              code: "aaaa",
              name: "SWANSON,SONA Z",
              graded: 500,
              averageGraded: 50,
              gpa: 3.1,
            },
            {
              id: "2",
              code: "bbbb",
              name: "WENG,Z KEVIN",
              graded: 600,
              averageGraded: 50,
              gpa: 3.0,
            },
            {
              id: "3",
              code: "cccc",
              name: "zachary smith",
              graded: 700,
              averageGraded: 50,
              gpa: 3.2,
            },
            {
              id: "4",
              code: "dddd",
              name: "ZANE LI",
              graded: 400,
              averageGraded: 50,
              gpa: 3.4,
            },
          ]),
        explorePage: () => {
          throw new Error("should not call explorePage");
        },
      },
      instructorsQueryFromUrl(new URLSearchParams("letter=Z")),
      "en",
    );
    expect(dir.entries.map((e) => e.name)).toEqual([
      "zachary smith",
      "ZANE LI",
    ]);
  });

  it("returns empty entries when no instructor starts with the selected letter", async () => {
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: () =>
          Promise.resolve([
            {
              id: "1",
              code: "aaaa",
              name: "SWANSON,SONA Z",
              graded: 500,
              averageGraded: 50,
              gpa: 3.1,
            },
            {
              id: "2",
              code: "bbbb",
              name: "WENG,Z KEVIN",
              graded: 600,
              averageGraded: 50,
              gpa: 3.0,
            },
          ]),
        explorePage: () => {
          throw new Error("should not call explorePage");
        },
      },
      instructorsQueryFromUrl(new URLSearchParams("letter=Z")),
      "en",
    );
    expect(dir.entries).toEqual([]);
    expect(dir.pages).toBe(1);
  });

  it("loads default pages with sparklines and subject filter chips", async () => {
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: () => {
          throw new Error("should not call searchInstructors");
        },
        explorePage: () =>
          Promise.resolve({
            rows: [
              {
                id: "0006043085",
                code: "vzghw",
                name: "MARC RENAULT",
                codes: [],
                graded: 6001,
                averageGraded: 166,
                gpa: 2.99,
                grades: sampleGrades,
                cues: undefined,
                courseCount: 0,
                lastTerm: undefined,
              },
            ],
            pages: 3,
            subjects: [{ id: "266", label: "Computer Sciences" }],
            instructors: [],
            firstTerm: undefined,
          }),
      },
      instructorsQueryFromUrl(new URLSearchParams("subjects=266")),
      "en",
    );
    expect(dir.pages).toBe(3);
    expect(dir.subjects).toEqual([{ id: "266", label: "Computer Sciences" }]);
    expect(dir.entries[0]?.grades).toEqual(sampleGrades);
  });

  it("filters default pages by instructor and returns their chips", async () => {
    const requests: unknown[] = [];
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: () => {
          throw new Error("should not call searchInstructors");
        },
        explorePage: (request) => {
          requests.push(request);
          return Promise.resolve({
            rows: [],
            pages: 1,
            subjects: [],
            instructors: [{ id: "0003024902", label: "ERIC BACH" }],
            firstTerm: undefined,
          });
        },
      },
      instructorsQueryFromUrl(new URLSearchParams("instructors=3024902")),
      "en",
    );
    expect(requests).toEqual([
      expect.objectContaining({
        instructors: ["0003024902"],
        sort: "graded",
        ascending: false,
      }),
    ]);
    expect(dir.instructors).toEqual([{ id: "0003024902", label: "ERIC BACH" }]);
  });

  it("asks for the page in the URL's sort and keeps each row's activity", async () => {
    const requests: unknown[] = [];
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: () => {
          throw new Error("should not call searchInstructors");
        },
        explorePage: (request) => {
          requests.push(request);
          return Promise.resolve({
            rows: [
              {
                id: "0006043085",
                code: "vzghw",
                name: "MARC RENAULT",
                codes: [],
                graded: 6001,
                averageGraded: 166,
                gpa: 2.99,
                grades: sampleGrades,
                cues: undefined,
                courseCount: 4,
                lastTerm: termFromCode(1262),
              },
            ],
            pages: 1,
            subjects: [],
            instructors: [],
            firstTerm: undefined,
          });
        },
      },
      instructorsQueryFromUrl(new URLSearchParams("sort=name")),
      "en",
    );
    expect(requests).toEqual([
      expect.objectContaining({ sort: "name", ascending: true }),
    ]);
    expect(dir.entries[0]?.activity).toEqual({
      courseCount: 4,
      lastTerm: termFromCode(1262),
    });
  });
});
