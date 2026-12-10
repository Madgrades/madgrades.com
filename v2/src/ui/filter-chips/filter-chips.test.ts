import { experimental_AstroContainer as AstroContainer } from "astro/container";
import FilterChips from "./filter-chips.astro";

describe("FilterChips", () => {
  it("links each chip to the page without its filter", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FilterChips, {
      props: {
        chips: [{ label: "Mathematics", removeHref: "/search?query=a" }],
      },
    });
    expect(html).toMatch(
      /<a class="chip filter-pill-active[^"]*" href="\/search\?query=a" aria-label="Remove filter Mathematics"/,
    );
  });

  it("renders nothing without filters", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FilterChips, {
      props: { chips: [] },
    });
    expect(html).not.toContain("<ul");
  });
});
