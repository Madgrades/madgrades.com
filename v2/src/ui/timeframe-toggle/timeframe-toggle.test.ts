import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { ApiTiming } from "../../api/server/api-timing.ts";
import { noFlags } from "../../site/flags/flag-evaluation.ts";
import TimeframeToggle from "./timeframe-toggle.astro";

describe("TimeframeToggle", () => {
  it("highlights the active cookie preset by default", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(TimeframeToggle, {
      request: new Request("https://madgrades.com/courses/gxsj"),
      locals: {
        look: "parity",
        apiTiming: new ApiTiming(),
        flags: noFlags,
        timeframePreset: "5y",
      },
    });
    expect(html).toContain('data-timeframe-choice="5y" aria-current="true"');
    expect(html).toContain(
      'href="/timeframe?to=all&amp;back=%2Fcourses%2Fgxsj"',
    );
    expect(html).toContain(
      'href="/timeframe?to=10y&amp;back=%2Fcourses%2Fgxsj"',
    );
  });

  it("leaves all three presets unselected when a custom range is active in the URL", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(TimeframeToggle, {
      request: new Request(
        "https://madgrades.com/courses/gxsj?from=1212&to=1244",
      ),
      locals: {
        look: "parity",
        apiTiming: new ApiTiming(),
        flags: noFlags,
        timeframePreset: "5y",
      },
    });
    expect(html).not.toContain('aria-current="true"');
    expect(html).toContain(
      'href="/timeframe?to=all&amp;back=%2Fcourses%2Fgxsj"',
    );
    expect(html).toContain(
      'href="/timeframe?to=5y&amp;back=%2Fcourses%2Fgxsj"',
    );
    expect(html).toContain(
      'href="/timeframe?to=10y&amp;back=%2Fcourses%2Fgxsj"',
    );
  });
});
