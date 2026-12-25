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
  it("says all only when the data does", async () => {
    const said = await render("x-bs", [
      group(1, "Complete all of the following:", all, ["A 1", "A 2"]),
    ]);
    expect(said).toContain("Take all of these");
    const silent = await render("x-bs", [
      group(1, "", unstated, ["A 1", "A 2"]),
    ]);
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
    const semesters = await render("x-bs", [
      group(1, "2 semesters of Greek", unstated, ["A 1", "A 2"]),
    ]);
    expect(semesters).not.toContain("Check the catalog for how many");
    const theme = await render("x-bs", [
      group(1, "", unstated, ["A 1", "A 2"], "THEME 1: LAW"),
    ]);
    expect(theme).toContain("Check the catalog for how many");
    const phase = await render("x-bs", [
      group(1, "Phase One: Design Core", unstated, ["A 1", "A 2"]),
    ]);
    expect(phase).toContain("Check the catalog for how many");
  });

  it("lets the credits beside a list say how much of it", async () => {
    const credits = { min: 6, max: 6 };
    const html = await render("x-bs", [
      { ...group(1, "Area", unstated, ["A 1", "A 2"]), credits },
    ]);
    expect(html).toMatch(/<p class="rule"[^>]*> ?6 credits/);
    expect(html).not.toContain("Check the catalog for how many");
  });

  it("boxes one row of choices without saying to pick", async () => {
    const row = {
      ...group(1, "", unstated, []),
      lines: [
        {
          ownCredits: true,
          options: ["MATH 431", "MATH 309"].map((listing) => ({
            listings: [listing],
            title: "",
          })),
        },
      ],
    };
    const html = await render("x-bs", [row]);
    expect(html).toContain("One of these");
    expect(html).toContain("the catalog lists MATH 431 or MATH 309");
    expect(html).not.toContain("Pick one");
    expect(html).not.toContain("Check the catalog for how many");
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

  it("counts a fold of pairs as options, as the overview does", async () => {
    const pairs = Array.from({ length: 5 }, (_, index) => ({
      ownCredits: false,
      options: [{ listings: [`A ${String(index)}`, "B 1"], title: "" }],
    }));
    const html = await render("x-bs", [
      { ...group(1, "Thesis", unstated, []), lines: pairs },
    ]);
    expect(html).toContain("Show 5 listed options");
    expect(html).toContain("the catalog lists 5 options");
  });

  it("counts the same rows in the overview and on the fold", async () => {
    // Computer Sciences: one of its rows is "COMP SCI 536 or 538".
    const rows = group(1, "", { kind: "courses", count: 2 }, [
      "A 1",
      "A 2",
      "A 3",
      "A 4",
    ]);
    const choice = {
      ownCredits: false,
      options: ["A 5", "A 6"].map((listing) => ({
        listings: [listing],
        title: "",
      })),
    };
    const html = await render("x-bs", [
      { ...rows, lines: [...rows.lines, choice] },
    ]);
    expect(html).toContain("2 of 5 courses");
    expect(html).toContain("Show all 5");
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

  it("links a section's first line to the section's heading", async () => {
    const html = await render("x-bs", [
      group(1, "", unstated, ["A 1", "A 2"], "CORE"),
      group(2, "Theory", unstated, ["B 1"], "DEPTH"),
      group(3, "", unstated, ["C 1"], "DEPTH"),
    ]);
    expect(html).toMatch(/<h3 class="section-heading" id="section-1"/);
    expect(html).toContain('href="#section-1"');
    // A list with a name of its own starts at that.
    expect(html).toContain('href="#group-2"');
    expect(html).toContain('href="#group-3"');
  });

  it("shows the lists and paragraphs of a long text", async () => {
    const html = await render("x-bs", [
      {
        ...group(
          1,
          "Students must take 24 credits of electives. Plan ahead.\n\u2022 One lab\n\u2022 One seminar\nThen, in order:\n1. Declare\n2. Apply\nAsk an advisor.",
          unstated,
          [],
        ),
        credits: { min: 24, max: 24 },
      },
    ]);
    const text = /<div class="rule text".*?<\/div>/.exec(html)?.[0] ?? "";
    expect(text).toContain('lang="en"');
    expect(text.replace(/ class="astro-\w+"| (?=<)|(?<=>) /g, "")).toContain(
      '<p>Students must take 24 credits of electives. Plan ahead.</p><ul><li>One lab</li><li>One seminar</li></ul><p>Then, in order:</p><ol start="1"><li>Declare</li><li>Apply</li></ol><p>Ask an advisor.</p>',
    );
    const overview = /<nav class="overview.*?<\/nav>/.exec(html)?.[0] ?? "";
    expect(overview).toContain("see the full text below \u00b7 24 credits");
    expect(overview).not.toContain("One lab");
  });

  it("gives a section of words alone a line in the overview", async () => {
    const html = await render("x-bs", [
      group(1, "Theory", unstated, ["A 1"]),
      group(
        2,
        "BFA students must participate at least once in the exhibit. It is held in spring.",
        unstated,
        [],
        "EXHIBIT",
      ),
    ]);
    const overview = /<nav class="overview.*?<\/nav>/.exec(html)?.[0] ?? "";
    expect(overview).toMatch(
      /href="#section-2"[^>]*>BFA students must participate at least once in the exhibit\.</,
    );
    expect(overview).not.toContain("held in spring");
  });

  it("tells lists with the same words apart by their courses", async () => {
    const label = "At least one of the following courses:";
    const one = { kind: "courses", count: 1 } as const;
    const html = await render("x-bs", [
      group(1, label, one, ["A 1", "A 2"]),
      group(2, label, one, ["B 1", "B 2", "B 3", "B 4"]),
    ]);
    const overview = /<nav class="overview.*?<\/nav>/.exec(html)?.[0] ?? "";
    const lines = overview.replace(/<[^>]+>/g, "");
    expect(lines).toMatch(/the following courses \u00b7 A 1, A 2(?!,)/);
    expect(lines).toContain(
      "the following courses \u00b7 B 1, B 2, B 3, \u2026",
    );
  });

  it("repeats no long paragraph in the overview", async () => {
    const words = `Students must ${"plan ahead ".repeat(18)}each year.`;
    const html = await render("x-bs", [
      group(1, words, unstated, []),
      group(2, "Theory", unstated, ["A 1", "A 2"]),
    ]);
    expect(html.split(words)).toHaveLength(2);
    expect(html).toContain("See the full text below");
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

describe("MajorPage: statements, totals and limits", () => {
  const says = (number: number, label: string, section?: string) =>
    group(number, label, unstated, [], section);
  const gpa =
    "\u2022 2.000 GPA in all major courses \u2022 15 credits, taken in residence";
  const overviewOf = (html: string) =>
    html.split("data-major-overview")[1]?.split("</nav>")[0] ?? "";

  it("shows statements in a row as one list and one line at the top", async () => {
    const html = await render("x-bs", [
      says(1, "Ethnic Studies: Complete 3 credits with the Designation."),
      says(2, "Global Perspectives: Complete 3 credits from the list below."),
      group(3, "Global Perspectives Courses", unstated, ["A 1", "A 2"]),
    ]);
    expect(html.match(/data-major-run/g)).toHaveLength(1);
    expect(html).toContain('<li id="group-2"');
    expect(html).toMatch(/<strong[^>]*>Ethnic Studies:<\/strong> <span/);
    expect(html.match(/<h4/g)).toHaveLength(1);
    expect(overviewOf(html).match(/<li/g)).toHaveLength(2);
  });

  it("closes a table with its total and leaves it out of the overview", async () => {
    const html = await render("x-bs", [
      group(1, "Core", unstated, ["A 1", "A 2"]),
      { ...says(2, "Total Credits"), credits: { min: 64, max: 70 } },
    ]);
    expect(html).toContain("data-major-total");
    expect(html).toContain("64 to 70 credits");
    expect(overviewOf(html)).not.toContain("Total Credits");
  });

  it("names grade and residence rules in one line, and only claims to leave out what it does", async () => {
    const html = await render("x-bs", [
      group(1, "", all, ["A 1", "A 2"]),
      says(2, gpa, "RESIDENCE AND QUALITY OF WORK"),
    ]);
    expect(overviewOf(html)).toContain("grade and residence rules");
    expect(html).toContain("and admission, general education, and school");
    const without = await render("x-bs", [group(1, "", all, ["A 1", "A 2"])]);
    expect(without).toContain("admission, GPA, residence, general education");
    const gradesOnly = await render("x-bs", [
      group(1, "", all, ["A 1", "A 2"]),
      says(2, "Students must have a 2.000 GPA.", "QUALITY OF WORK"),
    ]);
    expect(gradesOnly).toContain("and admission, residence, general education");
    expect(overviewOf(gradesOnly)).toContain("grade rules");
  });

  it("heads needed rows after a named choice in the reader's language", async () => {
    const rows = [
      {
        ...group(
          1,
          "Design - Complete one of the following:",
          { kind: "courses", count: 1 } as const,
          ["A 1", "A 2"],
        ),
        credits: { min: 3, max: 3 },
      },
      group(2, "", unstated, ["B 1", "B 2"]),
    ].map((entry, index) => ({
      ...entry,
      lines: entry.lines.map((line) => ({ ...line, ownCredits: index === 1 })),
    }));
    const html = await render("x-bs", rows);
    expect(html).toMatch(/<h4 class="group-heading"> ?Also needed/);
    expect(overviewOf(html)).toMatch(/Also needed<\/a>: B 1 and B 2/);
    const spanish = (entries: typeof rows) =>
      render("x-bs", entries, {}, [], "es");
    expect(await spanish(rows)).toContain("También se necesitan");
    expect(
      await spanish(
        rows.map((entry) => ({ ...entry, lines: entry.lines.slice(0, 1) })),
      ),
    ).toMatch(/También se necesita\b/);
  });

  it("shows a footnote whole in the body, and not in the overview", async () => {
    const note = "A 100, A 200: Students may count only one of these.";
    const html = await render("x-bs", [
      group(1, "Core", all, ["A 100", "A 200", "A 300"]),
      says(2, note),
    ]);
    expect(html).toContain(note);
    expect(overviewOf(html)).not.toContain("A 100, A 200:");
    expect(overviewOf(html).match(/<li/g)).toHaveLength(1);
  });

  it("prints a section's heading once when a footnote opens it", async () => {
    const note = "A 100, A 200: Students may count only one of these.";
    const html = await render("x-bs", [
      says(1, note),
      group(2, "Core", all, ["A 100", "A 200", "A 300"]),
    ]);
    expect(html.match(/class="section-heading"/g)).toHaveLength(1);
    expect(html.indexOf('class="section-heading"')).toBeLessThan(
      html.indexOf(note),
    );
    expect(overviewOf(html)).not.toContain("A 100, A 200:");
  });

  it("sums the major up with the Guide's whole table, and the total at the top", async () => {
    const row = (number: number, label: string, count: number) => ({
      ...says(number, label, "SUMMARY OF REQUIREMENTS"),
      credits: { min: count, max: count },
    });
    const html = await render("x-bs", [
      row(1, "Core", 40),
      row(2, "Free Electives", 4),
      row(3, "Total Credits", 129),
      group(4, "", all, ["A 1", "A 2"]),
    ]);
    const table = /<table data-major-summary.*?<\/table>/.exec(html)?.[0] ?? "";
    expect(
      [...table.matchAll(/<th[^>]*>([^<]*)<\/th><td[^>]*>([^<]*)/g)].map(
        ([, label, credits]) => [label, credits],
      ),
    ).toEqual([
      ["Core", "40 credits"],
      ["Free Electives", "4 credits"],
      ["Total Credits", "129 credits"],
    ]);
    expect(html).toContain('id="row-3"');
    expect(overviewOf(html)).toMatch(/href="#row-3".*129 credits/);
    expect(overviewOf(html)).toContain("Free Electives");
    expect(overviewOf(html)).not.toContain("40 credits");
  });

  it("gives two halves of a row their credits together", async () => {
    const html = await render("x-bs", [
      says(1, "Area Electives (see below) AND"),
      { ...says(2, "One Advanced Elective"), credits: { min: 18, max: 18 } },
    ]);
    expect(overviewOf(html)).toMatch(
      /Area Electives \(see below\) AND One Advanced Elective.* 18 credits/,
    );
    expect(overviewOf(html).match(/<li/g)).toHaveLength(1);
  });

  it("offers every option when one goes on with more courses", async () => {
    const html = await render("x-bs", [
      says(1, "Choose one option:"),
      group(2, "Option A, Biology:", unstated, ["A 1", "A 2"]),
      group(3, "Option B, Biocore:", unstated, ["B 1", "B 2"]),
      group(4, "Plus two from:", { kind: "courses", count: 2 }, [
        "B 3",
        "B 4",
        "B 5",
      ]),
      group(5, "Option C, Zoology:", unstated, ["C 1", "C 2"]),
    ]);
    expect(overviewOf(html)).toContain("Choose one option");
    expect(overviewOf(html)).not.toMatch(/Plus two|Option C/);
    expect(html).toContain("Plus two from");
    expect(html).toContain("Option C, Zoology");
    // The one that goes on is no option of its own beside A, B and C.
    expect(html.match(/class="group option"/g)).toHaveLength(3);
    expect(html.match(/class="group option goes-on"/g)).toHaveLength(1);
  });
});

describe("MajorPage: overview lines that say enough", () => {
  const says = (number: number, label: string, section?: string) =>
    group(number, label, unstated, [], section);
  const overview = async (...groups: RequirementGroup[]) =>
    (
      /<nav class="overview.*?<\/nav>/.exec(
        await render("x-bs", groups),
      )?.[0] ?? ""
    )
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ");
  const withLineCredits = (entry: RequirementGroup): RequirementGroup => ({
    ...entry,
    lines: entry.lines.map((line) => ({ ...line, ownCredits: true })),
  });

  it("says a choice that is no course is one of several", async () => {
    const groups = [
      group(1, "Select one of the following: AP score of 4", unstated, [
        "A 1",
        "A 2",
      ]),
    ];
    expect(await overview(...groups)).toContain("1 of 3 options");
    const html = await render("x-bs", groups);
    expect(html).toContain("Pick one");
    expect(html).toMatch(/data-major-catalog-text[^>]*> ?AP score of 4/);
    // Two such lines are told apart by it.
    const second = group(
      2,
      "Complete one option: Placement into B 3",
      unstated,
      ["B 1", "B 2"],
    );
    expect(await overview(...groups, second)).toContain(
      "1 of 3 options \u00b7 Placement into B 3, B 1, B 2",
    );
  });

  it("names the courses under words that only remark on them", async () => {
    const list = (label: string) =>
      withLineCredits(group(1, label, unstated, ["A 1", "A 2"]));
    const listed = "the catalog lists A 1 and A 2";
    for (const label of [
      "Up to two courses may be applied to the certificate.",
      "The major is 30 credits, with 15 from required courses as follows:",
    ]) {
      expect(await overview(list(label)), label).toContain(listed);
    }
    for (const label of [
      "Select a minimum of 2 credits in consultation with an advisor",
      "One course is required",
    ]) {
      expect(await overview(list(label)), label).not.toContain(listed);
    }
  });

  it("says what a long text is about where nothing names it", async () => {
    const bullets = "\n\u2022 One lab\n\u2022 One seminar";
    const words = `A major teaches much. It requires 30 credits.${bullets}`;
    expect(await overview(says(1, words, "REQUIREMENTS"))).toContain(
      "It requires 30 credits. \u00b7 see the full text below",
    );
    // A heading right over the line names it already.
    expect(
      await overview(group(1, "Theory", all, ["A 1"]), says(2, words, "DEPTH")),
    ).toContain("DepthSee the full text below");
  });

  it("names the requirement after one with no name", async () => {
    const credits = (count: number) => ({
      credits: { min: count, max: count },
    });
    expect(
      await overview(
        { ...says(1, "At least one elective from any area"), ...credits(18) },
        {
          ...says(
            2,
            "Technical Elective: Any engineering course from a degree-granting program",
          ),
          ...credits(2),
        },
      ),
    ).toMatch(
      /any area \u00b7 18 credits \u00b7 Technical Elective \(2 credits\)/,
    );
  });

  it("counts a list with choices among its rows in options", async () => {
    const either = {
      ownCredits: false,
      options: ["A 1", "A 2"].map((listing) => ({
        listings: [listing],
        title: "",
      })),
    };
    const list = group(1, "Electives", { kind: "credits", count: 6 }, [
      "B 1",
      "B 2",
    ]);
    expect(await overview(list)).toContain("6 credits from 2 courses");
    expect(
      await overview({ ...list, lines: [...list.lines, either] }),
    ).toContain("6 credits from 3 options");
  });
});
