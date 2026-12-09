import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../../i18n/i18n.ts";
import AboutPage from "./about-page.astro";

async function render(locale: RenderLocale): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () => container.renderToString(AboutPage));
}

describe("AboutPage", () => {
  it("has one h1 and a section headed for each topic", async () => {
    const html = await render("en");
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain("About Madgrades");
    for (const heading of [
      "Get involved",
      "Contributors",
      "Data and accuracy",
      "Advertisements",
    ]) {
      expect(html).toMatch(new RegExp(`<h2[^>]*>${heading}</h2>`));
    }
  });

  it("keeps today's sections in today's order", async () => {
    const html = await render("en");
    const help = html.indexOf("Get involved");
    const data = html.indexOf("Data and accuracy");
    const ads = html.indexOf("Advertisements");
    expect(help).toBeGreaterThan(0);
    expect(data).toBeGreaterThan(help);
    expect(ads).toBeGreaterThan(data);
  });

  it("keeps the footer's #data link target on the data section", async () => {
    const html = await render("en");
    expect(html).toMatch(/<section[^>]*id="data"/);
    expect(html).toContain('href="https://registrar.wisc.edu/grade-reports/"');
    expect(html).toContain("without warranty of any kind");
  });

  it("links the feedback email and the source code", async () => {
    const html = await render("en");
    expect(html).toContain('href="mailto:hello@madgrades.com"');
    expect(html).not.toContain("jotform.com");
    expect(html).not.toMatch(/href="mailto:hello@madgrades\.com"[^>]*target=/);
    expect(html).toContain("Email hello@madgrades.com");
    expect(html).toContain('href="https://github.com/Madgrades"');
  });

  it("lists audited contributors with GitHub profile and avatar links", async () => {
    const html = await render("en");
    expect(html).toMatch(/<section[^>]*id="contributors"/);
    expect(html).toContain('href="https://github.com/thekeenant"');
    expect(html).toContain(
      'src="https://avatars.githubusercontent.com/thekeenant?s=80"',
    );
    expect(html).toContain("Keenan Thompson");
    expect(html).toContain('href="https://github.com/CadenKruckeberg"');
    expect(html).toContain("Caden Kruckeberg");
    expect(html).toContain("@samyak-here");
  });

  it("has no em-dashes", async () => {
    expect(await render("en")).not.toContain("—");
  });

  it("is translated for Chinese visitors", async () => {
    const html = await render("zh-CN");
    expect(html).toContain("关于 Madgrades");
    expect(html).toContain("贡献者");
    expect(html).toContain("数据与准确性");
  });

  it("is translated for Spanish visitors", async () => {
    const html = await render("es");
    expect(html).toContain("Colaboradores");
    expect(html).toContain("Escribir a hello@madgrades.com");
  });
});
