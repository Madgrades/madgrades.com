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
      expect(html).toContain(`datetime="${entry.date}"`);
    }
  });

  it("shows dates as text, not as links to the entry", async () => {
    const html = await render();
    expect(html).not.toMatch(/<a\b[^>]*href="#/);
  });

  it("keeps the anchors older links point to", async () => {
    const html = await render();
    expect(html).toContain('id="gpa-math"');
    expect(html).toContain('id="cite-and-print"');
  });

  it("has no intro line under the heading", async () => {
    const html = await render();
    expect(html).not.toContain('class="subtitle');
    expect(html).not.toContain("newest first");
  });

  it("shows each screenshot lazily, sized, in both themes and the reader's language", async () => {
    const html = await render("es");
    const images = [...html.matchAll(/<img\b[^>]*>/g)].map((match) => match[0]);
    expect(images.length).toBeGreaterThanOrEqual(6);
    for (const image of images) {
      expect(image).toContain('loading="lazy"');
      expect(image).toMatch(/width="\d+"/);
      expect(image).toMatch(/height="\d+"/);
      expect(image).toMatch(/alt="[^"]{20,}"/);
      expect(image).toMatch(/-es-390[^"]*\.webp/);
    }
    expect(html).toContain('type="image/avif"');
    expect(html).toContain("shot-light");
    expect(html).toContain("shot-dark");
  });

  it("marks itself so opening it clears the page corner's dot", async () => {
    expect(await render()).toContain("data-whats-new-page");
  });

  it("shows the launch highlights with links to try them", async () => {
    const html = await render();
    expect(html).toContain("<h1");
    expect(html).toContain("Meet the new Madgrades");
    expect(html).toContain('href="/shortlist"');
    expect(html).toContain("Every piece of data shows its sources");
    expect(html).not.toContain('href="/search"');
    expect(html).not.toContain("—");
  });

  it("tells a news entry in full and links to its report", async () => {
    const html = await render();
    expect(html).toContain("Keeping up with a flood of bots");
    expect(html).toContain("Merry Christmas (Eve)!");
    expect(html).toMatch(
      /href="https:\/\/github\.com\/Madgrades\/madgrades\.com\/issues\/\d+"[^>]*>\s*Read the report/,
    );
  });

  it("is translated", async () => {
    expect(await render("es")).toContain("Conoce el nuevo Madgrades");
    expect(await render("zh-CN")).toContain("全新的 Madgrades");
  });
});
