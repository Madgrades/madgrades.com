import { describe, expect, it } from "vitest";
import type {
  MajorView,
  RequirementGroup,
} from "../../../domain/program/major.ts";
import { majorSections } from "./major-sections.ts";

const course = (id: string, code: string, title: string) => ({
  id,
  code,
  number: "",
  subjectCodes: [],
  title,
  graded: 0,
  averageGraded: 0,
  gpa: undefined,
});

const group = (
  number: number,
  listings: readonly string[],
  rule: RequirementGroup["rule"] = { kind: "all" },
): RequirementGroup => ({
  number,
  section: "CORE",
  label: "",
  rule,
  lines: listings.map((listing) => ({
    options: [{ listings: [listing], title: `Guide title of ${listing}` }],
  })),
  ranges: [],
});

const view: MajorView = {
  slug: "computer-sciences-bs",
  name: "Computer Sciences, BS",
  degree: "BS",
  isMajor: true,
  found: true,
  citation: undefined,
  groups: [
    group(1, ["COMP SCI 300", "COMP SCI 400", "COMP SCI 999"]),
    group(2, []),
  ],
  courses: new Map([
    [
      "COMP SCI 300",
      {
        listing: "COMP SCI 300",
        course: course("a", "abcd", "Programming II"),
        grades: { kind: "none" },
      },
    ],
    [
      "COMP SCI 400",
      {
        listing: "COMP SCI 400",
        course: course("b", "efgh", "Programming III"),
        grades: { kind: "none" },
      },
    ],
  ]),
  links: [{ courseId: "b", earlierId: "a", kind: "required" }],
};

describe("majorSections", () => {
  it("links known courses and keeps the Guide's title for unknown ones", () => {
    const { groups } = majorSections(view);
    expect(groups[0]?.lines.map((line) => line[0]?.courses[0])).toEqual([
      {
        listing: "COMP SCI 300",
        title: "Programming II",
        href: "/courses/abcd/programming-ii",
        grades: { kind: "none" },
      },
      {
        listing: "COMP SCI 400",
        title: "Programming III",
        href: "/courses/efgh/programming-iii",
        grades: { kind: "none" },
      },
      {
        listing: "COMP SCI 999",
        title: "Guide title of COMP SCI 999",
        href: undefined,
        grades: undefined,
      },
    ]);
  });

  it("leaves out groups that name no course", () => {
    expect(majorSections(view).groups.map((group) => group.id)).toEqual([
      "group-1",
    ]);
  });

  it("orders the courses by their links", () => {
    expect(
      majorSections(view).order.map((step) =>
        step.courses.map((c) => c.listing),
      ),
    ).toEqual([["COMP SCI 300"], ["COMP SCI 400"]]);
  });
});
