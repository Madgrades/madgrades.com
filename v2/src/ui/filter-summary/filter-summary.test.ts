import { experimental_AstroContainer as AstroContainer } from "astro/container";
import FilterSummary from "./filter-summary.astro";

describe("FilterSummary", () => {
  it("counts the filters and links each chip to the page without it", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FilterSummary, {
      props: {
        sheetId: "filters",
        chips: [{ label: "Mathematics", removeHref: "/search?query=a" }],
      },
    });
    expect(html).toContain('href="#filters"');
    expect(html).toContain('data-open-sheet="filters"');
    expect(html).toContain('aria-label="Filters, 1 active"');
    expect(html).toMatch(
      /<a class="chip[^"]*" href="\/search\?query=a" aria-label="Remove filter Mathematics"/,
    );
  });

  it("shows no count or chips without filters", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FilterSummary, {
      props: { sheetId: "filters", chips: [] },
    });
    expect(html).toContain('aria-label="Filters"');
    expect(html).not.toContain("badge");
    expect(html).not.toContain("<ul");
  });
});
