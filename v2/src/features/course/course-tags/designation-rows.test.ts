import { describe, expect, it } from "vitest";
import { withLocale } from "../../../i18n/i18n.ts";
import { designationGlossMessages } from "./designation-rows.messages.ts";
import { designationRow, designationRows } from "./designation-rows.ts";

const row = (category: string, value: string, someSections = false) =>
  withLocale("en", () =>
    designationRow({ category, value, someSections, slug: undefined }),
  );

describe("designationRow", () => {
  it("links the value to its list of courses only when the API names one", () => {
    const linked = withLocale("en", () =>
      designationRow({
        category: "Core GenEd",
        value: "Social & Behavioral Science",
        someSections: false,
        slug: "core-gened/social-and-behavioral-science",
      }),
    );
    expect(linked.href).toBe(
      "/search?designation=core-gened%2Fsocial-and-behavioral-science",
    );
    expect(row("Core GenEd", "Social & Behavioral Science").href).toBe(
      undefined,
    );
  });

  it("labels each category plainly and keeps the catalog's value", () => {
    expect(row("Core GenEd", "Social & Behavioral Science")).toMatchObject({
      label: "Gen Ed",
      value: "Social & Behavioral Science",
    });
    expect(row("Breadth", "Social Science").label).toBe("Breadth");
    expect(row("Level", "Elementary")).toMatchObject({
      label: "Level",
      value: "Elementary",
    });
    expect(row("L&S Credit", "L&S Liberal Arts and Science")).toMatchObject({
      label: "L&S credit",
      value: "Counts as liberal arts and science credit",
    });
  });

  it("splits Comm QR into Communication and Quantitative Reasoning", () => {
    expect(row("Comm QR", "Communication B").label).toBe("Communication");
    expect(row("Comm QR", "Quantitative Reasoning A").label).toBe(
      "Quantitative Reasoning",
    );
  });

  it("shortens the catalog's own Level definitions", () => {
    expect(row("Level", "Elementary").gloss).toBe(
      "Introductory; usually open to all students, including first-years",
    );
    expect(row("Level", "Advanced").gloss).toBe(
      "Has sensible prerequisites, for a gradual mastery of material",
    );
  });

  it("keeps every note short: one line on desktop, two on a phone", () => {
    for (const descriptor of Object.values(designationGlossMessages)) {
      expect(descriptor.message.length).toBeLessThanOrEqual(80);
    }
  });

  it("shows notes only for the catalog edition they were checked against", () => {
    const line = (academicYear: string) => ({
      catalogCode: "PSYCH 202",
      academicYear,
      url: "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
      archiveUrl:
        "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
      page: 3100,
      designations: [
        {
          category: "Level",
          value: "Elementary",
          someSections: false,
          slug: "level/elementary",
        },
      ],
    });
    withLocale("en", () => {
      expect(designationRows(line("2026-27"))[0]?.gloss).toBeDefined();
      expect(designationRows(line("2027-28"))[0]).toEqual({
        label: "Level",
        value: "Elementary",
        gloss: undefined,
        href: "/search?designation=level%2Felementary",
      });
    });
  });

  it("shows no gloss for a value the catalog doesn't define, and the category as printed for an unknown one", () => {
    expect(
      row("Breadth", "Humanities or Social Science").gloss,
    ).toBeUndefined();
    expect(row("New Thing", "Something")).toEqual({
      label: "New Thing",
      value: "Something",
      gloss: undefined,
      href: undefined,
    });
  });

  it("marks a designation that holds for some sections only", () => {
    expect(row("Honors", "Honors Optional (%)", true).value).toBe(
      "Honors Optional (%) (some sections)",
    );
  });

  it("never says 'Guide' on its own", () => {
    const all = [
      row("Core GenEd", "Humanities & Arts"),
      row("Grad 50%", "Counts toward 50% graduate coursework requirement"),
      row("Workplace", "Workplace Experience"),
    ];
    for (const r of all) {
      expect(`${r.label} ${r.value} ${r.gloss ?? ""}`).not.toMatch(/Guide/);
    }
  });
});
