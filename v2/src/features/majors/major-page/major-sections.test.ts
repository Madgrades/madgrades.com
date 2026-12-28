import { describe, expect, it } from "vitest";
import type {
  MajorView,
  RequirementGroup,
} from "../../../domain/program/major.ts";
import { majorSections } from "./major-sections.ts";
import { catalogNotes } from "../../../domain/program/catalog-notes.ts";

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
  credits: undefined,
  lines: listings.map((listing) => ({
    ownCredits: false,
    options: [{ listings: [listing], title: `Guide title of ${listing}` }],
  })),
  ranges: [],
});

/** The page's lists of courses, without its sections and statements. */
const listsOf = (major: MajorView) =>
  majorSections(major).flatMap((section) =>
    section.entries.filter((entry) => entry.kind === "list"),
  );

const view: MajorView = {
  slug: "computer-sciences-bs",
  name: "Computer Sciences, BS",
  degree: "BS",
  school: "",
  isMajor: true,
  found: true,
  citation: undefined,
  notes: catalogNotes("", ""),
  options: [],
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
        titles: ["Programming II"],
        inCatalog: true,
        grades: { kind: "none" },
        lastTerm: undefined,
      },
    ],
    [
      "COMP SCI 400",
      {
        listing: "COMP SCI 400",
        course: course("b", "efgh", "Programming III"),
        titles: ["Programming III"],
        inCatalog: true,
        grades: { kind: "none" },
        lastTerm: undefined,
      },
    ],
  ]),
};

describe("majorSections", () => {
  it("keeps a row naming no real course as a note, apart from the choices", () => {
    const groups = listsOf({
      ...view,
      groups: [
        {
          ...group(1, ["COMP SCI 300"]),
          lines: [
            {
              ownCredits: false,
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
    const groups = listsOf(view);
    expect(groups[0]?.lines.map((line) => line[0]?.courses[0])).toEqual([
      {
        listing: "COMP SCI 300",
        codes: ["COMP SCI 300"],
        title: "Guide title of COMP SCI 300",
        href: "/courses/abcd",
        numberReused: false,
        grades: { kind: "none" },
        taken: 0,
        lastTerm: undefined,
      },
      {
        listing: "COMP SCI 400",
        codes: ["COMP SCI 400"],
        title: "Guide title of COMP SCI 400",
        href: "/courses/efgh",
        numberReused: false,
        grades: { kind: "none" },
        taken: 0,
        lastTerm: undefined,
      },
      {
        listing: "COMP SCI 999",
        codes: ["COMP SCI 999"],
        title: "Guide title of COMP SCI 999",
        href: undefined,
        numberReused: false,
        grades: undefined,
        taken: 0,
        lastTerm: undefined,
      },
    ]);
  });

  it("shows a reused number's new course without the old one's numbers", () => {
    const old = {
      listing: "PSYCH 507",
      course: course("a", "abcd", "Psychology of Personality"),
      titles: ["Psychology of Personality"],
      inCatalog: false,
      grades: { kind: "none" as const },
      lastTerm: undefined,
    };
    const [list] = listsOf({
      ...view,
      groups: [
        {
          ...group(1, []),
          lines: [
            {
              ownCredits: false,
              options: [
                {
                  listings: ["PSYCH 507"],
                  title: "Introduction to Clinical Psychology",
                },
              ],
            },
          ],
        },
      ],
      courses: new Map([["PSYCH 507", old]]),
    });
    expect(list?.lines[0]?.[0]?.courses[0]).toMatchObject({
      title: "Introduction to Clinical Psychology",
      numberReused: true,
      href: undefined,
      grades: undefined,
      lastTerm: undefined,
    });
  });

  it("gives courses taken together their own titles and the Guide's note", () => {
    const [list] = listsOf({
      ...view,
      groups: [
        {
          ...group(1, []),
          lines: [
            {
              ownCredits: false,
              options: [
                {
                  listings: ["COMP SCI 300", "COMP SCI 400"],
                  title: "Programming II and Programming III (recommended)",
                },
              ],
            },
          ],
        },
      ],
    });
    const option = list?.lines[0]?.[0];
    expect(option?.courses.map((entry) => entry.title)).toEqual([
      "Programming II",
      "Programming III",
    ]);
    expect(option?.note).toBe("recommended");
  });

  it("leaves out groups that name no course", () => {
    expect(listsOf(view).map((group) => group.id)).toEqual(["group-1"]);
  });

  it("leaves advice out of the groups", () => {
    const advised: MajorView = {
      ...view,
      groups: [
        ...view.groups,
        { ...group(3, ["COMP SCI 400"]), section: "RECOMMENDED ELECTIVES" },
      ],
    };
    expect(listsOf(advised).map((group) => group.id)).toEqual(["group-1"]);
  });

  it("lists a choice's options most taken first", () => {
    const card = (listing: string, graded: number) =>
      [
        listing,
        {
          listing,
          course: { ...course(listing, listing, listing), graded },
          titles: [listing],
          inCatalog: true,
          grades: { kind: "none" as const },
          lastTerm: undefined,
        },
      ] as const;
    const pick: MajorView = {
      ...view,
      groups: [group(1, ["A 1", "B 2", "C 3"], { kind: "courses", count: 1 })],
      courses: new Map([card("A 1", 10), card("B 2", 500), card("C 3", 90)]),
    };
    expect(
      listsOf(pick)[0]?.lines.map((line) => line[0]?.courses[0]?.listing),
    ).toEqual(["B 2", "C 3", "A 1"]);
  });

  it("keeps a list with no rule in the Guide's order", () => {
    const listed: MajorView = {
      ...view,
      groups: [group(1, ["COMP SCI 400", "COMP SCI 300"])],
    };
    expect(
      listsOf(listed)[0]?.lines.map((line) => line[0]?.courses[0]?.listing),
    ).toEqual(["COMP SCI 400", "COMP SCI 300"]);
  });

  it("keeps a list's ranges, and its courses in order of electives taken", () => {
    const range = { subject: "BIOLOGY", first: 300, last: 699 };
    const [electives] = listsOf({
      ...view,
      groups: [
        {
          ...group(1, ["COMP SCI 300", "COMP SCI 400"], {
            kind: "credits",
            count: 6,
          }),
          ranges: [range],
        },
      ],
    });
    expect(electives?.ranges).toEqual([range]);
    expect(electives?.rule).toEqual({ kind: "credits", count: 6 });
  });

  it("gives the two halves of a split group their own anchors", () => {
    const row = (listing: string, ownCredits: boolean) => ({
      ownCredits,
      options: [{ listings: [listing], title: "" }],
    });
    const lists = listsOf({
      ...view,
      groups: [
        {
          ...group(9, [], { kind: "courses", count: 1 }),
          label: "Select one of the following:",
          credits: { min: 5, max: 9 },
          lines: [row("A 1", false), row("A 2", false), row("B 1", true)],
        },
      ],
    });
    expect(lists.map((list) => list.id)).toEqual(["group-9", "group-9-2"]);
  });

  it("makes each option of a pick-one group its own line", () => {
    const choice: RequirementGroup = {
      ...group(1, []),
      label: "Complete one:",
      rule: { kind: "courses", count: 1 },
      lines: [
        {
          ownCredits: false,
          options: [{ listings: ["COMP SCI 300"], title: "" }],
        },
        {
          ownCredits: false,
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
      label: "Complete all of the following:",
      rule: { kind: "all" },
    };
    const groups = listsOf({ ...view, groups: [choice, both] });
    expect(groups[0]?.lines.map((line) => line.length)).toEqual([1, 1, 1]);
    expect(groups[1]?.lines.map((line) => line.length)).toEqual([1, 2]);
  });

  it("keeps courses joined by or as one line of a credits group", () => {
    const line = (...listings: string[]) => ({
      ownCredits: false,
      options: listings.map((listing) => ({ listings: [listing], title: "" })),
    });
    const credits: RequirementGroup = {
      ...group(1, [], { kind: "credits", count: 18 }),
      lines: [line("BOTANY 400", "BOTANY 401"), line("GEOG 301")],
    };
    const lengthsOf = (entry: RequirementGroup) =>
      listsOf({ ...view, groups: [entry] })[0]?.lines.map(
        (options) => options.length,
      );
    expect(lengthsOf(credits)).toEqual([2, 1]);
    // From one row alone the credits can come from both.
    expect(lengthsOf({ ...credits, lines: credits.lines.slice(0, 1) })).toEqual(
      [1, 1],
    );
  });
});
