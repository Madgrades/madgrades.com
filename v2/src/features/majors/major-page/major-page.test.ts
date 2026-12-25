import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { catalogNotes } from "../../../domain/program/catalog-notes.ts";
import type {
  MajorSummary,
  MajorView,
  RequirementGroup,
} from "../../../domain/program/major.ts";
import { termFromCode, type Term } from "../../../domain/terms/term.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import MajorPage from "./major-page.astro";

const edition = "guide-catalog:ay:2026-27:2";
const group = (
  number: number,
  label: string,
  rule: RequirementGroup["rule"],
  listings: readonly string[],
  section = "CORE",
): RequirementGroup => ({
  number,
  section,
  label,
  rule,
  credits: undefined,
  lines: listings.map((listing) => ({
    ownCredits: false,
    options: [{ listings: [listing], title: "" }],
  })),
  ranges: [],
});
const all = { kind: "all" } as const;
const unstated = { kind: "unstated" } as const;

const render = (
  slug: string,
  groups: readonly RequirementGroup[],
  more: Partial<MajorView> = {},
  instead: readonly MajorSummary[] = [],
  locale: "en" | "es" = "en",
) =>
  withLocale(locale, async () => {
    const container = await AstroContainer.create();
    const major: MajorView = {
      slug,
      name: "Test, BS",
      degree: "BS",
      school: "",
      isMajor: true,
      found: true,
      citation: {
        academicYear: "2026-27",
        archiveUrl: "https://example.com/guide.pdf",
        page: 70,
      },
      notes: catalogNotes(edition, slug),
      options: [],
      groups,
      courses: new Map(),
      ...more,
    };
    const html = await container.renderToString(MajorPage, {
      props: { major, instead },
    });
    // Without the scoped-style classes Astro adds.
    return html.replace(/\s+/g, " ").replace(/ astro-\w+/g, "");
  });

describe("MajorPage: how much of a list", () => {
  it("says all only when the Guide's label does", async () => {
    const said = await render("x-bs", [
      group(1, "Complete all of the following:", all, ["A 1", "A 2"]),
    ]);
    expect(said).toContain("Take all of these");
    const silent = await render("x-bs", [group(1, "", all, ["A 1", "A 2"])]);
    expect(silent).not.toContain("Take all of these");
    expect(silent).toContain("Check the catalog for how many");
    expect(silent).toContain("the catalog lists A 1 and A 2");
  });

  it("doesn't ask how many of one course, or where a heading says so", async () => {
    const one = await render("x-bs", [group(1, "", unstated, ["A 1"])]);
    expect(one).not.toContain("Check the catalog for how many");
    const heading = await render("x-bs", [
      group(1, "", unstated, ["A 1", "A 2"], "CORE COURSES, 9 CREDITS"),
    ]);
    expect(heading).not.toContain("Check the catalog for how many");
    const theme = await render("x-bs", [
      group(1, "", unstated, ["A 1", "A 2"], "THEME 1: LAW"),
    ]);
    expect(theme).toContain("Check the catalog for how many");
  });

  it("tells one course from several", async () => {
    expect(
      await render("x-bs", [
        group(1, "Calculus (complete all):", all, ["A 1"]),
      ]),
    ).toContain("Take this course");
  });

  it("says a section is one of the paths a student picks between", async () => {
    const html = await render("x-bs", [
      group(1, "", unstated, ["A 1"], "Turf Focus"),
      group(2, "", unstated, ["B 1"], "Soil Focus"),
    ]);
    expect(html.match(/data-major-path/g)).toHaveLength(2);
  });
});

describe("MajorPage: choices", () => {
  const pick = { kind: "courses", count: 1 } as const;

  it("marks the lists of one option as options", async () => {
    const html = await render("x-bs", [
      group(1, "Complete one of the following options:", pick, []),
      group(2, "Option 1:", unstated, ["A 1"]),
      group(3, "Option 2:", unstated, ["B 1"]),
    ]);
    expect(html.match(/class="group option"/g)).toHaveLength(2);
    expect(html).toContain("One option");
    expect(html).not.toContain("data-major-alternatives");
  });

  it("says options are alternatives when nothing says how many", async () => {
    const html = await render("x-bs", [
      group(1, "Option 1:", unstated, ["A 1"]),
      group(2, "Option 2:", unstated, ["B 1"]),
    ]);
    expect(html).toContain("2 options to choose from");
    expect(html.match(/class="group option"/g)).toHaveLength(2);
    expect(html).not.toContain("Pick one");
  });

  it("asks how many once over several lists", async () => {
    const html = await render("x-bs", [
      group(1, "Ancient history", unstated, ["A 1", "A 2"]),
      group(2, "Ancient art", unstated, ["B 1"]),
      group(3, "Ancient religion", unstated, ["C 1"]),
    ]);
    expect(html.match(/data-major-uncounted/g)).toHaveLength(1);
    expect(html.match(/Check the catalog for how many/g)).toHaveLength(1);
  });

  it("doesn't ask how many where a sentence above says so", async () => {
    const html = await render("x-bs", [
      group(1, "Take one course from three of these areas.", unstated, []),
      group(2, "Ancient history", unstated, ["A 1", "A 2"]),
      group(3, "Ancient art", unstated, ["B 1", "B 2"]),
    ]);
    expect(html).not.toContain("Check the catalog for how many");
  });

  it("asks nothing of a list that is there for information", async () => {
    const html = await render("x-bs", [
      group(1, "", unstated, ["A 1", "A 2"], "ADDITIONAL INFORMATION"),
    ]);
    expect(html).toContain("Additional information");
    expect(html).not.toContain("Check the catalog for how many");
  });

  it("says when a course was last taught long ago", async () => {
    const card = (lastTerm: Term | undefined): MajorView["courses"] =>
      new Map([
        [
          "A 1",
          {
            listing: "A 1",
            course: {
              id: "a",
              code: "abcd",
              number: "1",
              subjectCodes: [],
              title: "Old course",
              graded: 0,
              averageGraded: 0,
              gpa: undefined,
            },
            titles: ["Old course"],
            inCatalog: true,
            grades: { kind: "none" },
            lastTerm,
          },
        ],
      ]);
    const groups = [group(1, "", unstated, ["A 1"])];
    const old = termFromCode(1164);
    expect(await render("x-bs", groups, { courses: card(old) })).toContain(
      "Last taught Spring 2016",
    );
    expect(
      await render("x-bs", groups, { courses: card(undefined) }),
    ).not.toContain("Last taught");
  });

  it("says a range has no upper end", async () => {
    const range = (last: number | undefined) =>
      render("x-bs", [
        {
          ...group(1, "Electives", unstated, []),
          ranges: [{ subject: "COMP SCI", first: 400, last }],
        },
      ]);
    expect(await range(undefined)).toContain(
      "Any COMP SCI course numbered 400 or above",
    );
    expect(await range(679)).toContain(
      "Any COMP SCI course numbered 400 to 679",
    );
  });

  it("opens a folded list on paper", async () => {
    const html = await render("x-bs", [
      group(1, "Electives", unstated, ["A 1", "A 2", "A 3", "A 4", "A 5"]),
    ]);
    expect(html).toMatch(/<details class="more" data-print-expand/);
    expect(html).toMatch(/<summary data-print-hide/);
  });
});

describe("MajorPage: headings", () => {
  it("says what it doesn't show, and links the catalog", async () => {
    const html = await render("x-bs", [group(1, "", unstated, ["A 1"])]);
    expect(html).toContain("Courses the catalog lists");
    expect(html).not.toContain("Requirements in full");
    expect(html).toMatch(
      /data-major-not-shown[^>]*>(?:(?!<\/p>).)*leave out whole requirements(?:(?!<\/p>).)*guide\.pdf/,
    );
  });

  it("gives every section of the overview a heading once one has one", async () => {
    const html = await render("x-bs", [
      group(1, "Theory", unstated, ["A 1", "A 2"], "CORE"),
      group(2, "", unstated, ["B 1", "B 2"], "ELECTIVES"),
    ]);
    const overview = /<nav class="overview.*?<\/nav>/.exec(html)?.[0] ?? "";
    expect(overview.match(/<h3/g)).toHaveLength(2);
    // One list, so a screen reader counts its lines once.
    expect(overview.match(/<ul/g)).toHaveLength(1);
    expect(overview).toMatch(/<h3[^>]*>(?:(?!<\/h3>).)*Electives/);
  });

  it("repeats no long paragraph in the overview", async () => {
    const words = `Students must ${"plan ahead ".repeat(18)}each year.`;
    const html = await render("x-bs", [
      group(1, words, unstated, []),
      group(2, "Theory", unstated, ["A 1", "A 2"]),
    ]);
    expect(html.split(words)).toHaveLength(2);
    expect(html).toContain("See the catalog's words".replace("'", "&#39;"));
  });

  it("marks the Guide's English in another language", async () => {
    const words = "Students choose courses from these in consultation.";
    const html = await render(
      "x-bs",
      [group(1, `Theory: ${words}`, unstated, ["A 1", "A 2"], "CORE")],
      {},
      [],
      "es",
    );
    const lang = [...html.matchAll(/lang="en"[^>]*>\s*([^<]*)/g)].map(
      (match) => match[1]?.trim() ?? "",
    );
    expect(lang).toContain("Core");
    expect(lang.some((text) => text.includes("consultation"))).toBe(true);
  });
});

describe("MajorPage: what else the Guide says", () => {
  it.each([
    ["nursing-bsn-collaborative-program", "For registered nurses.", "nursing"],
    ["life-sciences-communication-bs", "Science Communication BS", "Fall 2027"],
  ])("says who %s is for, or its new name", async (slug, lead, detail) => {
    const html = await render(slug, []);
    const standing = /<p class="standing"[^>]*>.*?<\/p>/.exec(html)?.[0] ?? "";
    expect(standing).toContain(lead);
    expect(standing).toContain(detail);
  });

  it.each([
    ["transfer", "at least 12 college credits"],
    ["registered-nurse", "associate's degree or diploma in nursing"],
    ["bachelors-degree", "course catalog"],
  ] as const)("explains entry for %s students", async (entry, detail) => {
    const html = await render("x-bs", [], {
      notes: { ...catalogNotes(edition, "x-bs"), entry },
    });
    expect(html).toContain("data-major-standing");
    expect(html.replace(/&#39;/g, "'")).toContain(detail);
  });

  it("says when a closing major ends", async () => {
    expect(await render("animal-sciences-bs", [])).toContain(
      "says this program ends in Fall 2028",
    );
  });

  it("says a major takes no new students, and what it points to", async () => {
    const html = await render("animal-sciences-bs", [], {}, [
      {
        slug: "genetics-bs",
        name: "Genetics, BS",
        degree: "BS",
        school: "",
        page: undefined,
        notes: catalogNotes(edition, "genetics-bs"),
      },
    ]);
    expect(html).toContain("No new students after Spring 2024.");
    expect(html).toContain('href="/majors/genetics-bs"');
  });

  it("says when nobody has checked, and nothing when there is no notice", async () => {
    const checked = await render("economics-bs", []);
    expect(checked).not.toContain("data-major-standing");
    const unchecked = await render("economics-bs", [], {
      notes: catalogNotes("newer", "economics-bs"),
    });
    expect(unchecked).toContain("still takes new students");
    expect(unchecked).not.toContain("data-major-plan");
  });

  it("links the Guide's sample plan only where it prints one", async () => {
    const plan = await render("economics-bs", []);
    expect(plan).toContain("data-major-plan");
    expect(plan).toContain("https://example.com/guide.pdf");
    expect(await render("music-ba", [])).not.toContain("data-major-plan");
  });

  it("lists named options, each linked to its page", async () => {
    const options = [
      { name: "Organ", page: 71, notes: catalogNotes(edition, "organ") },
    ];
    const html = await render("music-bs", [], { options });
    expect(html).toContain("data-major-options");
    expect(html).toContain("requirements are listed under its options");
    expect(await render("music-bs", [])).not.toContain("data-major-options");
  });
});
