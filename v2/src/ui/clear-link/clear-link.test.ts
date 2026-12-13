import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import ClearLink from "./clear-link.astro";

describe("ClearLink", () => {
  it("says how many filters Clear removes, with no icon before it", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ClearLink, {
      props: { href: "/search", action: { kind: "clear", count: 2 } },
    });
    expect(html).toContain('href="/search"');
    expect(html).toContain("Clear (2)");
    expect(html).not.toContain("<svg");
  });

  it("says Reset, with its icon, where the default is not empty", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ClearLink, {
      props: { href: "/courses/x", action: { kind: "reset" } },
    });
    expect(html).toContain("Reset");
    expect(html).toContain("<svg");
    expect(html).not.toContain("Clear");
  });
});
