import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale } from "../../../i18n/i18n.ts";
import DesignationGone from "./designation-gone.astro";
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
    ).toBe("Courses that count for Gen Ed: Social & Behavioral Science");
  });

  it("names Comm QR's designations by their own labels, as alternatives", () => {
    expect(
      withLocale("en", () =>
        designationListTitle([
          designation("Comm QR", "Quantitative Reasoning A"),
          designation("Comm QR", "Communication B"),
        ]),
      ),
    ).toBe(
      "Courses that count for Quantitative Reasoning: Quantitative Reasoning A or Communication: Communication B",
    );
  });

  it("joins categories with and, since a course needs each", () => {
    expect(
      withLocale("en", () =>
        designationListTitle([
          designation("Breadth", "Social Science"),
          designation("Level", "Elementary"),
        ]),
      ),
    ).toBe(
      "Courses that count for Breadth: Social Science and Level: Elementary",
    );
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
      "Courses that count for Breadth: Humanities or Literature and Level: Advanced",
    );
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
