import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale } from "../../../i18n/i18n.ts";
import DesignationGone from "./designation-gone.astro";
import DesignationHeading from "./designation-heading.astro";
import { genEdListNote } from "../../../i18n/gen-ed-note.ts";
import { designationListTitle } from "./designation-list-name.ts";

const designation = (category: string, value: string) => ({
  slug: "x/y",
  category,
  value,
  courseCount: 1,
});

describe("designationListTitle", () => {
  it("names a designation by its course page row's plain label", () => {
    expect(
      withLocale("en", () =>
        designationListTitle([
          designation("Core GenEd", "Social & Behavioral Science"),
        ]),
      ),
    ).toBe("Courses tagged Core GenEd: Social & Behavioral Science");
  });

  it("names Comm QR's designations by their values alone, as alternatives", () => {
    expect(
      withLocale("en", () =>
        designationListTitle([
          designation("Comm QR", "Quantitative Reasoning A"),
          designation("Comm QR", "Communication B"),
        ]),
      ),
    ).toBe("Courses tagged Quantitative Reasoning A or Communication B");
  });

  it("joins categories with and, since a course needs each", () => {
    expect(
      withLocale("en", () =>
        designationListTitle([
          designation("Breadth", "Social Science"),
          designation("Level", "Elementary"),
        ]),
      ),
    ).toBe("Courses tagged Breadth: Social Science and Level: Elementary");
  });

  it("names one category's designations once, as alternatives", () => {
    expect(
      withLocale("en", () =>
        designationListTitle([
          designation("Breadth", "Humanities"),
          designation("Level", "Advanced"),
          designation("Breadth", "Literature"),
        ]),
      ),
    ).toBe(
      "Courses tagged Breadth: Humanities or Literature and Level: Advanced",
    );
  });
});

describe("designationListTitle for one tag", () => {
  it.each([
    ["Ethnic St", "Ethnic Studies", "Courses tagged Ethnic Studies"],
    [
      "Frgn Lang",
      "1st semester language",
      "Courses tagged 1st semester language",
    ],
    ["Level", "Intermediate", "Courses tagged Level: Intermediate"],
    ["L&S Credit", "L&S Liberal Arts and Science", "Courses tagged L&S credit"],
  ])("says %s: %s once", (category, value, title) => {
    expect(
      withLocale("en", () =>
        designationListTitle([designation(category, value)]),
      ),
    ).toBe(title);
  });

  it("keeps a translated label beside the catalog's English value", () => {
    expect(
      withLocale("es", () =>
        designationListTitle([designation("Comm QR", "Communication B")]),
      ),
    ).toBe("Cursos etiquetados como Comunicación: Communication B");
  });

  it("leaves the names to the chips past three tags", () => {
    const values = ["Humanities", "Literature", "Social Science", "Level"];
    const title = (count: number) =>
      withLocale("en", () =>
        designationListTitle(
          values.slice(0, count).map((v) => designation("Breadth", v)),
        ),
      );
    expect(title(3)).toContain("Humanities, Literature, or Social Science");
    // A course has any one of a group's tags, never "these" as if all.
    expect(title(4)).toBe("Courses with any of these catalog tags");
    expect(
      withLocale("en", () =>
        designationListTitle([
          ...values.slice(0, 3).map((v) => designation("Breadth", v)),
          designation("Level", "Elementary"),
        ]),
      ),
    ).toBe("Courses with a catalog tag from each group you chose");
  });
});

describe("genEdListNote", () => {
  const note = (...tags: (readonly [string, string])[]) =>
    withLocale("en", () =>
      genEdListNote(tags.map(([category, value]) => ({ category, value }))),
    );

  it("says who a requirement is for, whatever other tags are picked", () => {
    expect(note(["Core GenEd", "Humanities & Arts"])).toBe(
      "For students who started college in Summer 2026 or later",
    );
    expect(note(["Breadth", "Literature"], ["Level", "Elementary"])).toBe(
      "For students who started college before Summer 2026, and for many degrees",
    );
    expect(note(["Level", "Elementary"])).toBeUndefined();
  });

  it("tells the two sets of requirements apart when both are picked", () => {
    expect(
      note(
        ["Core GenEd", "Humanities & Arts"],
        ["Ethnic St", "Ethnic Studies"],
      ),
    ).toMatch(/^Core GenEd is for .* the other requirements for earlier/);
  });

  it("says Lab isn't always a science lab", () => {
    expect(note(["Core GenEd", "Natural Science & Wellness + Lab"])).toMatch(
      /^Active learning, not always a science lab\./,
    );
  });

  it("names the areas L&S also counts, until they are picked too", () => {
    const humanities = ["Breadth", "Humanities"] as const;
    const natural = ["Breadth", "Natural Science"] as const;
    expect(note(humanities, ["Ethnic St", "Ethnic Studies"])).toMatch(
      /In L&S and some other colleges, Literature courses count as Humanities too$/,
    );
    // An "or" tag's list opens both areas, so it says both.
    expect(note(humanities, natural)).toMatch(
      /Literature courses count as Humanities too, and Biological and Physical Science courses as Natural Science$/,
    );
    expect(note(humanities, ["Breadth", "Literature"])).not.toContain("L&S");
    expect(note(natural, ["Breadth", "Biological Science"])).toMatch(
      /count as Natural Science too$/,
    );
    expect(
      note(
        natural,
        ["Breadth", "Biological Science"],
        ["Breadth", "Physical Science"],
      ),
    ).not.toContain("L&S");
  });
});

// The two sets of requirements swapped in a translation would send students
// to the wrong list, and nothing on the page would look broken.
describe("genEdListNote in other languages", () => {
  it.each([
    ["es", "en el verano de 2026 o después", "antes del verano de 2026"],
    ["zh-CN", "2026 年夏季或之后", "2026 年夏季之前"],
  ] as const)("keeps before and after Summer 2026 apart in %s", (...args) => {
    const [locale, after, before] = args;
    const note = (category: string, value: string) =>
      withLocale(locale, () => genEdListNote([{ category, value }]));
    for (const value of [
      "Humanities & Arts",
      "Natural Science & Wellness + Lab",
    ]) {
      expect(note("Core GenEd", value)).toContain(after);
      expect(note("Core GenEd", value)).not.toContain(before);
    }
    for (const [category, value] of [
      ["Breadth", "Literature"],
      ["Breadth", "Humanities"],
      ["Breadth", "Natural Science"],
      ["Breadth", "Humanities or Social Science"],
      ["Comm QR", "Communication B"],
      ["Ethnic St", "Ethnic Studies"],
    ] as const) {
      expect(note(category, value)).toContain(before);
      expect(note(category, value)).not.toContain(after);
    }
  });
});

describe("DesignationHeading", () => {
  it("says the list isn't official and where to check, once", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(DesignationHeading, {
        props: {
          designations: [designation("Breadth", "Humanities")],
          count: "839 courses",
        },
      }),
    );
    expect(html.match(/Not official, and may be wrong/g)).toHaveLength(1);
    expect(html).toContain('href="https://registrar.wisc.edu/dars/"');
    expect(html).toContain('href="https://guide.wisc.edu/courses/"');
  });
});

describe("DesignationGone", () => {
  it("says the list is gone and links back to search", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(DesignationGone),
    );
    expect(html).toContain(
      "This course catalog list doesn&#39;t exist anymore.",
    );
    expect(html).toMatch(/<a class="button[^"]*" href="\/search"/);
    expect(html).toContain("Search all courses");
  });
});
