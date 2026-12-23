import preactRenderer from "@astrojs/preact/server.js";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import SearchFilters from "./search-filters.astro";

describe("SearchFilters", () => {
  it("renders radio and checkbox form controls with an Apply filters submit button", async () => {
    const container = await AstroContainer.create();
    container.addServerRenderer({
      name: "@astrojs/preact",
      renderer: preactRenderer,
    });
    const html = await container.renderToString(SearchFilters, {
      props: {
        query: "calculus",
        sorts: [
          { label: "Best match", value: "relevance", selected: false },
          { label: "Number (lowest first)", value: "number", selected: true },
          {
            label: "Number (highest first)",
            value: "number_desc",
            selected: false,
          },
        ],
        levels: [
          { label: "100s", value: "100", selected: false },
          { label: "200s", value: "200", selected: true },
          { label: "300s", value: "300", selected: true },
        ],
        offerings: [
          { label: "Any time", value: "", selected: false },
          { label: "Usually fall", value: "fall", selected: true },
        ],
        subjects: [],
        instructors: [],
        hidden: [],
        clear: { href: "/search?query=calculus", count: 2 },
      },
    });

    expect(html).toContain('type="radio" name="sort" value="number" checked');
    expect(html).toContain('type="checkbox" name="level" value="200" checked');
    expect(html).toContain('type="checkbox" name="level" value="300" checked');
    expect(html).toContain('type="radio" name="offering" value="fall" checked');
    expect(html).toContain(
      "Based on the last 3 academic years of course schedules.",
    );
    // The course-number pills, named apart from the catalog's Level.
    expect(html).toMatch(/<legend[^>]*>Course number<\/legend>/);
    // Apply filters follows the filters rather than sitting on them.
    expect(html.indexOf('class="actions')).toBeGreaterThan(
      html.lastIndexOf('type="radio" name="offering"'),
    );
    expect(html).toContain('type="submit"');
    expect(html).toContain("Apply filters");
    expect(html).not.toContain("<noscript>");
    expect(html).not.toContain("submitOnChange");
  });
});
