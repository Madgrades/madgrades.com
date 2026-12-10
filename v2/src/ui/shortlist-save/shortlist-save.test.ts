import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import ShortlistSave from "./shortlist-save.astro";

describe("ShortlistSave", () => {
  it("renders a save button with accessible labels and code attribute", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ShortlistSave, {
      props: {
        code: "gxsj",
        courseTitle: "Introduction to Algorithms",
      },
    });
    expect(html).toContain('data-shortlist-save="gxsj"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("Save Introduction to Algorithms to shortlist");
    expect(html).toContain("Save");
    expect(html).toMatch(/class="label-reserve[^"]*" aria-hidden="true"/);
    expect(html).toContain("Saved");
  });

  it("renders an icon-only button with title and aria-label when iconOnly is set", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ShortlistSave, {
      props: {
        code: "gxsj",
        courseTitle: "Introduction to Algorithms",
        compact: true,
        iconOnly: true,
      },
    });
    expect(html).toContain("icon-only");
    expect(html).toContain(
      'aria-label="Save Introduction to Algorithms to shortlist"',
    );
    expect(html).toContain('title="Save"');
    expect(html).not.toContain("label-box");
  });
});
