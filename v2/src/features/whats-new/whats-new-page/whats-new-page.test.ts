import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../../i18n/i18n.ts";
import { whatsNewEntries } from "../../../site/whats-new/whats-new-entries.ts";
import WhatsNewPage from "./whats-new-page.astro";

async function render(locale: RenderLocale = "en"): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () => container.renderToString(WhatsNewPage));
}

describe("WhatsNewPage", () => {
  it("lists every entry newest first, each with its own anchor", async () => {
    const html = await render();
    const ids = [...html.matchAll(/<li\b[^>]*>/g)]
      .map((match) => match[0])
      .filter((tag) => tag.includes('class="entry'))
      .map((tag) => /\bid="([^"]+)"/.exec(tag)?.[1]);
    expect(ids).toEqual(whatsNewEntries.map((entry) => entry.id));
    for (const entry of whatsNewEntries) {
      expect(html).toContain(`href="#${entry.id}"`);
      expect(html).toContain(`datetime="${entry.date}"`);
    }
  });

  it("marks itself so opening it clears the page corner's dot", async () => {
    expect(await render()).toContain("data-whats-new-page");
  });

  it("shows the launch highlights with links to try them", async () => {
    const html = await render();
    expect(html).toContain("<h1");
    expect(html).toContain("Meet the new Madgrades");
    expect(html).toContain('href="/shortlist"');
    expect(html).not.toContain("—");
  });

  it("is translated", async () => {
    expect(await render("es")).toContain("Conoce el nuevo Madgrades");
    expect(await render("zh-CN")).toContain("全新的 Madgrades");
  });
});
