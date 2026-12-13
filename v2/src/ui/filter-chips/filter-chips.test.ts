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

  it("marks a chip that wraps its label instead of cutting it off", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FilterChips, {
      props: {
        chips: [
          { label: "Mathematics", removeHref: "/search?a" },
          {
            label: "Gen Ed: Social & Behavioral Science",
            removeHref: "/search?b",
            wrap: true,
          },
        ],
      },
    });
    expect(html).toMatch(/<a class="chip filter-pill-active[^"]*" href="\/search\?a"/);
    expect(html).not.toMatch(/<a class="chip filter-pill-active wrap[^"]*" href="\/search\?a"/);
    expect(html).toMatch(
      /<a class="chip filter-pill-active wrap[^"]*" href="\/search\?b"/,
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
