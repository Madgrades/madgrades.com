import { describe, expect, it } from "vitest";
import { noGrades } from "../grades/grades.ts";
import { nextRequisites } from "./next-requisites.ts";
import type { PrerequisitesView } from "./prerequisites-view.ts";
import type { CourseCard } from "./requirement.ts";

const card = (
  listing: string,
  code: string | undefined,
  requisitesText: string | undefined,
  hasPage = true,
): CourseCard => ({
  listing,
  course: code === undefined ? undefined : { code, title: `Course ${code}` },
  grades: noGrades,
  hasPage,
  key: code ?? listing,
  requisitesText,
});

/** The page of `self`, whose words name these cards' listings in order. */
const page = (...cards: CourseCard[]): PrerequisitesView => ({
  course: {
    id: "self",
    code: "self",
    number: "403",
    subjectCodes: [],
    title: "Self",
    graded: 0,
    averageGraded: 0,
    gpa: undefined,
  },
  codes: ["PSYCH 403"],
  key: "self",
  guide: undefined,
  requirement: {
    kind: "understood",
    tree: {
      kind: "all",
      parts: cards.map(({ listing, key }) => ({
        kind: "course",
        listing,
        key,
        timing: "before",
        minGrade: undefined,
      })),
    },
  },
  restrictions: [],
  keptOut: [],
  exclusions: [],
  cards: new Map(cards.map((each) => [each.listing, each])),
  later: [],
});

describe("nextRequisites", () => {
  it("quotes each requisite's own words in the Guide's order, not the page's course", () => {
    const { rows, missing } = nextRequisites(
      page(
        card("B 2", "b", "A 1 or two others"),
        card("A 1", "a", "None"),
        card("PSYCH 403", "self", "B 2"),
      ),
    );
    expect(rows.map(({ listing, text }) => [listing, text])).toEqual([
      ["B 2", "A 1 or two others"],
      ["A 1", "None"],
    ]);
    expect(missing).toEqual([]);
  });

  it("lists a course once under two listings", () => {
    const { rows } = nextRequisites(
      page(card("B 2", "a", "None"), card("A 1", "a", "None")),
    );
    expect(rows.map(({ listing }) => listing)).toEqual(["B 2"]);
  });

  it("names a requisite we have nothing for, and links one whose words weren't sent", () => {
    const { rows, missing } = nextRequisites(
      page(
        card("B 2", undefined, undefined),
        card("A 1", "a", undefined, false),
        card("C 3", "c", undefined),
      ),
    );
    expect(missing).toEqual(["B 2", "A 1"]);
    expect(rows).toMatchObject([
      { listing: "C 3", hasPage: true, text: undefined },
    ]);
  });
});
