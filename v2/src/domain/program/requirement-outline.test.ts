import { describe, expect, it } from "vitest";
import type { RequirementGroup } from "./major.ts";
import { requirementOutline, sectionName } from "./requirement-outline.ts";

type Rule = RequirementGroup["rule"];
const unstated: Rule = { kind: "unstated" };
const all: Rule = { kind: "all" };
const courses = (count: number): Rule => ({ kind: "courses", count });

let next = 0;
/** A group, one single-course line per listing. */
const group = (
  label: string,
  rule: Rule,
  listings: readonly string[] = [],
  more: Partial<RequirementGroup> = {},
): RequirementGroup => ({
  number: next++,
  section: "CORE",
  label,
  rule,
  credits: undefined,
  lines: listings.map((listing) => ({
    ownCredits: false,
    options: [{ listings: [listing], title: "" }],
  })),
  ranges: [],
  ...more,
});

const entriesOf = (...groups: RequirementGroup[]) =>
  requirementOutline(groups).flatMap((section) => section.entries);

describe("requirementOutline: how many", () => {
  it("never says all of a list whose label says nothing", () => {
    expect(entriesOf(group("", all, ["A 1", "A 2"]))[0]).toMatchObject({
      rule: unstated,
    });
  });

  it("says all when the label does", () => {
    expect(
      entriesOf(group("Complete all of the following:", all, ["A 1", "A 2"])),
    ).toMatchObject([{ rule: all, sentence: undefined }]);
  });

  it("doesn't say a count the list can't be a choice for", () => {
    expect(
      entriesOf(group("Theory", courses(5), ["A 1", "A 2"]))[0],
    ).toMatchObject({ name: "Theory", rule: unstated });
  });

  it("shows the Guide's sentence when it says more than the count", () => {
    const words =
      "Complete one of the following (or may be satisfied by placement exam)";
    expect(
      entriesOf(group(`${words}:`, courses(1), ["A 1", "A 2"]))[0],
    ).toMatchObject({ sentence: words, rule: unstated });
  });

  it("keeps a name apart from a plain rule", () => {
    expect(
      entriesOf(group("Theory (complete one):", courses(1), ["A 1", "A 2"]))[0],
    ).toMatchObject({ name: "Theory", rule: courses(1), sentence: undefined });
  });

  it("keeps a sentence with no rule, and a short label as the name", () => {
    const words = "Students choose courses from these in consultation.";
    expect(
      entriesOf(
        group(words, unstated, ["A 1"]),
        group("Statistics\u2014one course", unstated, ["A 2"]),
      ),
    ).toMatchObject([
      { name: undefined, sentence: words },
      { name: "Statistics", sentence: "One course" },
    ]);
  });
});

describe("requirementOutline: the label's own words", () => {
  const words = (label: string, rule: Rule = unstated) => {
    const [entry] = entriesOf(group(label, rule, ["A 1", "A 2", "A 3"]));
    return entry?.kind === "list"
      ? [entry.name, entry.sentence, entry.rule.kind]
      : [];
  };

  it("splits a name from what the label asks for", () => {
    expect(words("Quantum Physics (complete either):")).toEqual([
      "Quantum Physics",
      "Complete either",
      "unstated",
    ]);
    expect(words("Organic Chemistry -complete the sequence")).toEqual([
      "Organic Chemistry",
      "Complete the sequence",
      "unstated",
    ]);
    expect(words("Microbiology Core (all required)")).toEqual([
      "Microbiology Core",
      "All required",
      "unstated",
    ]);
    expect(words("Genetics (no minimum)")).toEqual([
      "Genetics",
      "No minimum",
      "unstated",
    ]);
    expect(words("Physics --complete two", courses(2))).toEqual([
      "Physics",
      undefined,
      "courses",
    ]);
  });

  it("keeps parentheses that say something else in the name", () => {
    expect(words("Early Modern (Circa 1400 to 1800)")[0]).toBe(
      "Early Modern (Circa 1400 to 1800)",
    );
  });

  it('drops web addresses, page numbers and a cut "e.g."', () => {
    expect(
      words("Complete the design list: (https://guide.wisc.edu/x/)")[1],
    ).toBe("Complete the design list");
    expect(words("Any special topics course in NE (e.g.")[1]).toBe(
      "Any special topics course in NE",
    );
  });

  it("keeps a heading after a sentence with no period", () => {
    const words =
      "Students must complete 12 credits of courses at the 300 level";
    expect(
      entriesOf(
        group(words, unstated),
        group("Career Readiness", unstated, ["A 1", "A 2"]),
      ),
    ).toMatchObject([
      { kind: "statement", sentence: words },
      { kind: "list", name: "Career Readiness" },
    ]);
  });

  it('reads "One of the following" as a rule, never as a heading', () => {
    expect(
      entriesOf(group("One of the following", unstated, ["A 1", "A 2"])),
    ).not.toMatchObject([{ name: "One of the following" }]);
  });

  it("asks for one of a single line of choices", () => {
    const choices = group("Statics", unstated, [], {
      lines: [
        {
          ownCredits: false,
          options: [
            { listings: ["A 1"], title: "" },
            { listings: ["A 2"], title: "" },
          ],
        },
      ],
    });
    expect(entriesOf(choices)).toMatchObject([
      { name: "Statics", rule: courses(1) },
    ]);
  });

  it("knows a sentence asks for courses wherever its number stands", () => {
    expect(
      entriesOf(
        group(
          "At minimum, majors must complete one course from four of the eight categories.",
          unstated,
        ),
      ),
    ).toMatchObject([{ kind: "statement", asks: true }]);
  });
});

describe("requirementOutline: rows run into a choice", () => {
  const row = (listing: string, ownCredits: boolean) => ({
    ownCredits,
    options: [{ listings: [listing], title: "" }],
  });
  const chemistry = (...own: boolean[]) =>
    group("Select one of the following:", courses(1), [], {
      credits: { min: 5, max: 9 },
      lines: own.map((has, index) => row(`A ${String(index)}`, has)),
    });

  it("splits off the rows with credits of their own", () => {
    expect(entriesOf(chemistry(false, false, true, true))).toMatchObject([
      { rule: courses(1), lines: { length: 2 } },
      {
        name: undefined,
        rule: unstated,
        credits: undefined,
        lines: { length: 2 },
      },
    ]);
  });

  it("leaves a list alone when credits don't tell its rows apart", () => {
    expect(entriesOf(chemistry(true, true, true))).toHaveLength(1);
    expect(entriesOf(chemistry(false, true, false))).toHaveLength(1);
  });

  // Mechanical Engineering's Basic Science, whose rows all have credits.
  const either = {
    ownCredits: true,
    options: ["CHEM 103", "CHEM 104", "CHEM 109"].map((listing) => ({
      listings: [listing],
      title: "",
    })),
  };
  it.each([
    ["with a rule", courses(1)],
    ["without one", unstated],
  ])("keeps a choice to its own row, %s", (_, rule) => {
    const science = group("Select one of the following:", rule, [], {
      lines: [either, row("PHYSICS 202", true), row("COMP SCI 220", true)],
    });
    expect(entriesOf(science)).toMatchObject([
      { lines: [either] },
      {
        sentence: undefined,
        rule: unstated,
        lines: [{ ownCredits: true }, { ownCredits: true }],
      },
    ]);
  });

  it("leaves one course from each row, and a plain list, whole", () => {
    const lines = [either, either];
    expect(
      entriesOf(
        group("Select one course from each group:", courses(2), [], { lines }),
      ),
    ).toHaveLength(1);
    // Data Science's Data Ethics: single courses, one of them needed.
    expect(
      entriesOf(
        group("Data Ethics (complete one)", courses(1), [], {
          lines: [row("E C E 570", true), row("L I S 461", true)],
        }),
      ),
    ).toMatchObject([{ rule: courses(1), lines: { length: 2 } }]);
  });
});

describe("requirementOutline: statements and options", () => {
  it("offers the options after a choice, and what continues one", () => {
    expect(
      entriesOf(
        group("Complete one of the following options:", courses(1)),
        group("Option 1:", unstated, ["A 1"]),
        group("Option 2:", unstated, ["A 2"]),
        group("Complete two of the following:", courses(2), [
          "B 1",
          "B 2",
          "B 3",
        ]),
        group("Electives:", unstated, ["C 1"]),
      ).map((entry) =>
        entry.kind === "statement" ? entry.offers : entry.option,
      ),
    ).toEqual(["one", true, true, true, false]);
  });

  it("ends the options at a list with credits of its own", () => {
    expect(
      entriesOf(
        group("Complete one of the following options:", courses(1)),
        group("Option 1:", unstated, ["A 1"]),
        group("", all, ["B 1"], { credits: { min: 3, max: 3 } }),
      )[2],
    ).toMatchObject({ option: false });
  });

  it("keeps a rule stated over several lists as a sentence, not a rule on the first", () => {
    const words = "Complete one course from four of the five areas";
    expect(
      entriesOf(
        group(`${words}:`, courses(4)),
        group("Biological", unstated, ["A 1"]),
        group("Clinical", unstated, ["A 2"]),
      ),
    ).toMatchObject([
      { kind: "statement", sentence: words, asks: true, offers: undefined },
      { kind: "list", name: "Biological", rule: unstated },
      { kind: "list", name: "Clinical", rule: unstated },
    ]);
  });

  it("gives a heading's credits a line, never the first list's", () => {
    expect(
      entriesOf(
        group("Physical Environment", unstated, [], {
          credits: { min: 6, max: 6 },
        }),
        group("Select one:", courses(1), ["A 1", "A 2"]),
      ),
    ).toMatchObject([
      { kind: "statement", name: "Physical Environment", credits: { min: 6 } },
      { kind: "list", name: "Physical Environment", credits: undefined },
    ]);
  });
});

describe("requirementOutline: labels over other lists", () => {
  const section = (name: string) => ({ section: name });
  const text = (...groups: RequirementGroup[]) =>
    JSON.stringify(requirementOutline(groups));

  it.each([
    "Two courses required",
    "4 courses from at least 2 of these areas",
    "at least 13 credits from these areas",
    "Breadth areas",
    "Two courses, one each from (Research and Statistics courses)",
    "Take courses in groups 1-3",
    "Recommended courses do not count; complete one course from each group",
  ])("keeps %j over named lists", (label) => {
    const shown = text(
      group(`${label}:`, unstated),
      group("Humanities", unstated, ["A 1", "A 2"]),
      group("Science", unstated, ["B 1", "B 2"]),
    );
    expect(shown).toContain(label);
    expect(shown).toContain("Humanities");
    expect(shown).toContain("Science");
  });

  it("keeps a name whose lists stand in sections of their own", () => {
    expect(
      requirementOutline([
        group("Breadth areas", unstated),
        group("", unstated, ["B 1"], section("Biological")),
      ]),
    ).toMatchObject([
      { entries: [{ kind: "statement", sentence: "Breadth areas" }] },
      { name: "Biological" },
    ]);
  });

  it("names a section of the major's own after a named one", () => {
    const names = requirementOutline([
      group("", unstated, ["A 1"], section("BUSINESS CORE")),
      group("", unstated, ["B 1"], section("REQUIREMENTS FOR THE MAJOR")),
    ]).map(({ name }) => name);
    expect(names).toEqual(["Business core", "Requirements for the major"]);
  });
});

describe("requirementOutline: numbered options no words introduce", () => {
  const outline = () =>
    entriesOf(
      group("Option 1:", unstated, ["A 1"]),
      group("Option 2:", unstated, ["B 1"]),
      group("And one of the following electives:", unstated, ["C 1", "C 2"]),
      group("Capstone", unstated, ["D 1"]),
    );

  it("says they are alternatives, not how many", () => {
    expect(outline()).toMatchObject([
      { kind: "statement", offers: "alternatives", sentence: undefined },
      { name: "Option 1", option: true },
      { name: "Option 2", option: true },
      // Biochemistry's Option 2 is a course and one of these.
      { name: undefined, option: true },
      { name: "Capstone", option: false },
    ]);
  });

  it("says nothing of an option that stands alone", () => {
    expect(entriesOf(group("Option 1:", unstated, ["A 1"]))).toMatchObject([
      { kind: "list", name: "Option 1", option: false },
    ]);
  });
});

describe("requirementOutline: rows the table broke up", () => {
  it("makes a bare or join the rows on each side of it", () => {
    const entries = entriesOf(
      group("Complete the following courses:", all, ["A 1", "A 2"]),
      group("or", unstated, ["B 1", "C 1"]),
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      rule: all,
      lines: [
        { options: [{ listings: ["A 1"] }] },
        { options: [{ listings: ["A 2"] }, { listings: ["B 1"] }] },
        { options: [{ listings: ["C 1"] }] },
      ],
    });
  });

  it("stops saying all when a wrapped or label follows", () => {
    expect(
      entriesOf(
        group("Complete all:", all, ["A 1"]),
        group("or L I S/ Ethics", unstated, ["B 1"]),
      ),
    ).toMatchObject([{ rule: unstated, lines: [{}, {}] }]);
  });

  it("never names a list after a scrap of a row", () => {
    expect(
      entriesOf(
        group("3-4 Asia", unstated, ["A 1"]),
        group("requirements.", unstated, ["A 2"]),
      ).map((entry) => entry.name),
    ).toEqual([undefined, undefined]);
  });
});

describe("requirementOutline: sections", () => {
  it("leaves out advice, honors and other tables", () => {
    for (const section of [
      "PREPARATION FOR PHD",
      "HONORS IN THE MAJOR",
      "SUMMARY OF REQUIREMENTS",
      "Graduate Study",
    ]) {
      expect(
        requirementOutline([group("", unstated, ["A 1"], { section })]),
        section,
      ).toEqual([]);
    }
  });

  it("marks tracks as paths only when there are at least two", () => {
    const track = (name: string) =>
      group("", unstated, ["A 1"], { section: name });
    const paths = (...groups: RequirementGroup[]) =>
      requirementOutline(groups).map((section) => section.path);
    expect(
      paths(track("Fusion Focus Area"), track("Nuclear Focus Area")),
    ).toEqual([true, true]);
    expect(paths(track("Fusion Focus Area"), track("CORE"))).toEqual([
      false,
      false,
    ]);
    expect(
      paths(
        group(
          "Students must complete 1 of 3 focus areas: 1. Turf 2. Soil",
          courses(1),
        ),
        track("Turf"),
        track("Soil"),
      ),
    ).toEqual([false, true, true]);
  });

  it("names a section as the Guide does, without its boilerplate", () => {
    expect(sectionName("REQUIREMENTS FOR THE MAJOR")).toBeUndefined();
    expect(sectionName("FOUNDATION")).toBe("Foundation");
    expect(sectionName("EAST ASIAN STUDIES COURSES")).toBe(
      "East Asian studies courses",
    );
    expect(sectionName("REQUIRED I SY E COURSES")).toBe(
      "Required I SY E courses",
    );
    expect(sectionName("BUSINESS: RISK MANAGEMENT & INSURANCE (R M I)")).toBe(
      "Business: risk management & insurance (R M I)",
    );
  });
});
