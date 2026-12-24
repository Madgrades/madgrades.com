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

/** A call the case under test must not make. */
const unused = () => {
  throw new Error("should not be called");
};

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
        explorePage: unused,
        listInstructors: unused,
        instructorNameRange: unused,
      },
      instructorsQueryFromUrl(new URLSearchParams("query=renault")),
    );
    expect(dir.entries).toHaveLength(2);
    expect(dir.entries[0]?.href).toBe("/instructors/vzghw/marc-renault");
    expect(dir.entries[0]?.grades).toEqual(sampleGrades);
    expect(dir.entries[1]?.grades).toBeUndefined();
    expect(dir.pages).toBe(1);
  });

  it("pages every instructor with the chosen letter, with their total", async () => {
    const names = [
      "ALAN SMITH",
      ...Array.from({ length: 30 }, (_, n) => `MARC ${String(n + 10)}`),
      "NINA LI",
    ];
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: unused,
        explorePage: unused,
        instructorNameRange: () => Promise.resolve({ start: 1, end: 31 }),
        listInstructors: ({ offset, pageSize }) =>
          Promise.resolve({
            items: names.slice(offset, offset + pageSize).map((name) => ({
              id: name,
              code: "aaaa",
              name,
              graded: 50,
              averageGraded: 50,
              gpa: 3.1,
              grades: sampleGrades,
            })),
            total: names.length,
          }),
      },
      instructorsQueryFromUrl(new URLSearchParams("letter=M&page=2")),
    );
    expect(dir.entries.map((entry) => entry.name)).toEqual(names.slice(26, 31));
    expect(dir.entries[0]?.grades).toEqual(sampleGrades);
    expect(dir.pages).toBe(2);
    expect(dir.total).toBe(30);
  });

  it("loads default pages with sparklines and subject filter chips", async () => {
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: unused,
        listInstructors: unused,
        instructorNameRange: unused,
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
    );
    expect(dir.pages).toBe(3);
    expect(dir.subjects).toEqual([{ id: "266", label: "Computer Sciences" }]);
    expect(dir.entries[0]?.grades).toEqual(sampleGrades);
  });

  it("filters default pages by instructor and returns their chips", async () => {
    const requests: unknown[] = [];
    const dir = await loadInstructorsDirectory(
      {
        searchInstructors: unused,
        listInstructors: unused,
        instructorNameRange: unused,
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
        searchInstructors: unused,
        listInstructors: unused,
        instructorNameRange: unused,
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
