import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import ShareButton from "./share-button.astro";

describe("ShareButton", () => {
  it("renders an accessible Share button and hidden dialog drawer", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ShareButton, {
      props: { title: "Introduction to Algorithms" },
    });
    expect(html).toContain("data-share-trigger");
    expect(html).toContain('aria-label="Share Introduction to Algorithms"');
    expect(html).toContain("data-share-drawer");
    expect(html).toContain("data-share-copy");
    expect(html).toContain("Copy link");
    expect(html).toContain("Share via...");
  });

  it("serializes scoped preset and custom timeframe attributes onto the trigger", async () => {
    const container = await AstroContainer.create();
    const presetHtml = await container.renderToString(ShareButton, {
      props: {
        title: "Computer Sciences",
        timeframe: { kind: "preset", preset: "5y" },
      },
    });
    expect(presetHtml).toContain('data-share-range="5y"');

    const customHtml = await container.renderToString(ShareButton, {
      props: {
        title: "Marc Renault",
        timeframe: { kind: "custom", fromCode: 1202, toCode: 1264 },
      },
    });
    expect(customHtml).toContain('data-share-from="1202"');
    expect(customHtml).toContain('data-share-to="1264"');
  });
});
