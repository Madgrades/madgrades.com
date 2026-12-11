import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import SeasonalAmbiance from "./seasonal-ambiance.astro";

describe("SeasonalAmbiance", () => {
  it("renders nothing when season is none", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SeasonalAmbiance, {
      props: { season: "none" },
    });
    expect(html).not.toContain("seasonal-canvas");
    expect(html).not.toContain("<canvas");
  });

  for (const season of ["winter", "spring", "new-year"] as const) {
    it(`renders an aria-hidden canvas for ${season}`, async () => {
      const container = await AstroContainer.create();
      const html = await container.renderToString(SeasonalAmbiance, {
        props: { season },
      });
      expect(html).toContain("<canvas");
      expect(html).toContain(`data-season="${season}"`);
      expect(html).toContain('aria-hidden="true"');
    });
  }

  it("marks the canvas off by default when defaultOn is false", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SeasonalAmbiance, {
      props: { season: "winter", defaultOn: false },
    });
    expect(html).toContain('data-seasonal-default="off"');
  });

  it("marks the canvas on by default when defaultOn is true", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SeasonalAmbiance, {
      props: { season: "spring", defaultOn: true },
    });
    expect(html).toContain('data-seasonal-default="on"');
  });
});
