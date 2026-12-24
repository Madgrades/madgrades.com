import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { catalogNotes } from "../../../domain/program/catalog-notes.ts";
import type {
  MajorSummary,
  MajorView,
  RequirementGroup,
} from "../../../domain/program/major.ts";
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
) =>
  withLocale("en", async () => {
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
    return html.replace(/\s+/g, " ");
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

describe("MajorPage: what else the Guide says", () => {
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
