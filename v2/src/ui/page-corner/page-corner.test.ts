import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../i18n/i18n.ts";
import { whatsNewEntries } from "../../site/whats-new/whats-new-entries.ts";
import PageCorner from "./page-corner.astro";

async function render(welcome: boolean, locale: RenderLocale = "en") {
  const container = await AstroContainer.create();
  return withLocale(locale, () =>
    container.renderToString(PageCorner, { props: { welcome } }),
  );
}

describe("PageCorner", () => {
  it("is a link to /whats-new that opens a labelled dialog", async () => {
    const html = await render(false);
    expect(html).toMatch(
      /<a[^>]*class="page-corner[^"]*"[^>]*href="\/whats-new"/,
    );
    expect(html).toContain('aria-label="What\'s new"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-controls="whats-new-peel"');
    expect(html).toContain(`data-latest="${whatsNewEntries[0]?.id ?? ""}"`);
    expect(html).toMatch(
      /<dialog[^>]*id="whats-new-peel"[^>]*aria-labelledby="peel-title"/,
    );
    expect(html).toContain('aria-label="Close"');
  });

  it("lists the three newest entries, each linking to its anchor", async () => {
    const html = await render(false);
    const links = [...html.matchAll(/href="\/whats-new#([a-z0-9-]+)"/g)].map(
      (match) => match[1],
    );
    expect(links).toEqual(whatsNewEntries.slice(0, 3).map((entry) => entry.id));
  });

  it("hides the dot until the browser knows it has something unseen", async () => {
    const html = await render(false);
    expect(html).toMatch(/data-page-corner-dot[^>]*hidden/);
  });

  it("carries the welcome only on the beta site", async () => {
    const plain = await render(false);
    expect(plain).not.toContain("data-welcome");
    expect(plain).not.toContain("Welcome to the new Madgrades");

    const beta = await render(true);
    expect(beta).toContain("data-welcome");
    expect(beta).toContain("Welcome to the new Madgrades");
    expect(beta).toContain("Every piece of data shows its sources");
  });

  it("is translated", async () => {
    const es = await render(true, "es");
    expect(es).toContain("Bienvenido al nuevo Madgrades");
    expect(es).toContain("Ver todas las novedades");
  });
});
