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
    expect(html).toContain("Share link");
    expect(html).toContain("data-share-link-bar");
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

  it("serializes citation metadata onto the trigger and renders Cite this page in the drawer", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ShareButton, {
      props: {
        title: "Introduction to Algorithms",
        citation: {
          kind: "course",
          title: "Introduction to Algorithms",
          listing: "COMP SCI 577",
        },
      },
    });
    expect(html).toContain('data-cite-kind="course"');
    expect(html).toContain('data-cite-title="Introduction to Algorithms"');
    expect(html).toContain('data-cite-label="COMP SCI 577"');
    expect(html).toContain("data-share-cite");
    expect(html).toContain('data-cite-copy="apa"');
    expect(html).toContain('data-cite-copy="bibtex"');
  });
});
