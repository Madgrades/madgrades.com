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
  school: "",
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
  it("keeps a row naming no real course as a note, apart from the choices", () => {
    const { groups } = majorSections({
      ...view,
      groups: [
        {
          ...group(1, ["COMP SCI 300"]),
          lines: [
            {
              options: [
                {
                  listings: [],
                  title: "COMP SCI 6 -8 565 Introduction to Data Visualization",
                },
              ],
            },
          ],
        },
      ],
    });
    // The unread row is a note, never a choice the plan could pick.
    expect(groups[0]?.lines).toEqual([]);
    expect(groups[0]?.notes).toEqual([
      "COMP SCI 6 -8 565 Introduction to Data Visualization",
    ]);
  });

  it("links known courses and keeps the Guide's title for unknown ones", () => {
    const { groups } = majorSections(view);
    expect(groups[0]?.lines.map((line) => line[0]?.courses[0])).toEqual([
      {
        listing: "COMP SCI 300",
        codes: ["COMP SCI 300"],
        title: "Programming II",
        href: "/courses/abcd/programming-ii",
        grades: { kind: "none" },
        courseId: "a",
        taken: 0,
      },
      {
        listing: "COMP SCI 400",
        codes: ["COMP SCI 400"],
        title: "Programming III",
        href: "/courses/efgh/programming-iii",
        grades: { kind: "none" },
        courseId: "b",
        taken: 0,
      },
      {
        listing: "COMP SCI 999",
        codes: ["COMP SCI 999"],
        title: "Guide title of COMP SCI 999",
        href: undefined,
        grades: undefined,
        courseId: undefined,
        taken: 0,
      },
    ]);
  });

  it("leaves out groups that name no course", () => {
    expect(majorSections(view).groups.map((group) => group.id)).toEqual([
      "group-1",
    ]);
  });

  it("leaves advice out of the groups", () => {
    const advised: MajorView = {
      ...view,
      groups: [
        ...view.groups,
        { ...group(3, ["COMP SCI 400"]), section: "RECOMMENDED ELECTIVES" },
      ],
    };
    expect(majorSections(advised).groups.map((group) => group.id)).toEqual([
      "group-1",
    ]);
  });

  it("lists a choice's options most taken first", () => {
    const card = (listing: string, graded: number) =>
      [
        listing,
        {
          listing,
          course: { ...course(listing, listing, listing), graded },
          grades: { kind: "none" as const },
        },
      ] as const;
    const pick: MajorView = {
      ...view,
      groups: [group(1, ["A 1", "B 2", "C 3"], { kind: "courses", count: 1 })],
      courses: new Map([card("A 1", 10), card("B 2", 500), card("C 3", 90)]),
    };
    expect(
      majorSections(pick).groups[0]?.lines.map(
        (line) => line[0]?.courses[0]?.listing,
      ),
    ).toEqual(["B 2", "C 3", "A 1"]);
  });

  it("shows a run of unread groups under one heading as one", () => {
    const pieces: MajorView = {
      ...view,
      groups: [
        group(1, ["COMP SCI 300"], { kind: "unstated" }),
        group(2, ["COMP SCI 400"], { kind: "unstated" }),
        group(3, ["COMP SCI 999"]),
      ],
    };
    const { groups } = majorSections(pieces);
    expect(groups.map((g) => [g.id, g.lines.length])).toEqual([
      ["group-1", 2],
      ["group-3", 1],
    ]);
  });

  it("makes each option of a pick-one group its own line", () => {
    const choice: RequirementGroup = {
      ...group(1, []),
      rule: { kind: "courses", count: 1 },
      lines: [
        { options: [{ listings: ["COMP SCI 300"], title: "" }] },
        {
          options: [
            { listings: ["COMP SCI 400"], title: "" },
            { listings: ["COMP SCI 999", "COMP SCI 300"], title: "" },
          ],
        },
      ],
    };
    const both: RequirementGroup = {
      ...choice,
      number: 2,
      rule: { kind: "all" },
    };
    const { groups } = majorSections({ ...view, groups: [choice, both] });
    expect(groups[0]?.lines.map((line) => line.length)).toEqual([1, 1, 1]);
    expect(groups[1]?.lines.map((line) => line.length)).toEqual([1, 2]);
  });
});
