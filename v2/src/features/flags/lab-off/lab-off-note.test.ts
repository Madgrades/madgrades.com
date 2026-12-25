import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import LabOffNote from "./lab-off-note.astro";

describe("LabOffNote", () => {
  it("says the tag filter is off and links to its row", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(LabOffNote);
    expect(html).toContain("filter is off in this browser");
    expect(html).toMatch(/<a[^>]*href="\/labs#flag-catalog-tags"/);
  });
});
