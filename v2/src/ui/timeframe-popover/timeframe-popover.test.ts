import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import TimeframePopover from "./timeframe-popover.astro";

describe("TimeframePopover", () => {
  it("renders a zero-JS details trigger and preset links with site-wide note", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(TimeframePopover, {
      request: new Request("https://madgrades.com/courses/gxsj?range=5y"),
      props: {
        label: "Last 5 yrs Avg GPA",
        timeframe: { kind: "preset", preset: "5y" },
      },
    });
    expect(html).toContain("<details");
    expect(html).toContain("Last 5 yrs Avg GPA");
    expect(html).toContain(
      'href="/timeframe?to=all&amp;back=%2Fcourses%2Fgxsj"',
    );
    expect(html).toContain(
      'href="/timeframe?to=5y&amp;back=%2Fcourses%2Fgxsj"',
    );
    expect(html).toContain(
      'href="/timeframe?to=10y&amp;back=%2Fcourses%2Fgxsj"',
    );
    expect(html).toContain('data-timeframe-choice="5y" aria-current="true"');
    expect(html).toContain("Applies across the site.");
    // An overlay menu whose choices come back to this page, so a choice
    // replaces the page's own history entry, not the menu's.
    expect(html).toContain("data-overlay-menu");
    expect(html.match(/<a [^>]*data-timeframe-choice[^>]*>/g)).toHaveLength(3);
    expect(html.match(/<a [^>]*data-overlay-reload[^>]*>/g)).toHaveLength(3);
  });

  it("leaves all presets unselected when a custom range is active", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(TimeframePopover, {
      request: new Request(
        "https://madgrades.com/courses/gxsj?from=1212&to=1244",
      ),
      props: {
        label: "Custom Avg GPA",
        timeframe: { kind: "custom", fromCode: 1212, toCode: 1244 },
      },
    });
    expect(html).toContain("Custom Avg GPA");
    expect(html).not.toContain('aria-current="true"');
  });

  it("renders muted disabled rows with No grades when 5y or 10y are unavailable", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(TimeframePopover, {
      request: new Request("https://madgrades.com/courses/yvcq"),
      props: {
        label: "All-time Avg GPA",
        timeframe: { kind: "preset", preset: "all" },
        availability: { has5y: false, has10y: false },
      },
    });
    expect(html).toContain('data-timeframe-choice="all" aria-current="true"');
    expect(html).toContain('data-timeframe-disabled="5y"');
    expect(html).toContain('data-timeframe-disabled="10y"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain("No grades");
    expect(html).not.toContain('href="/timeframe?to=5y');
    expect(html).not.toContain('href="/timeframe?to=10y');
  });
});
