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

  it("explains extraction, matching, GPA, provenance, and audits in methodology", async () => {
    const html = await render("en");
    expect(html).toMatch(/<section[^>]*id="methodology"/);
    expect(html).toContain("PDF extraction and counts");
    expect(html).toContain("Cross-listed courses and instructors");
    expect(html).toContain("GPA, non-GPA marks, and ranges");
    expect(html).toContain("End-to-end provenance");
    expect(html).toContain("Audits and reporting errors");
    expect(html).toContain("SD/UD");
    expect(html).toContain("PDF page number");
    expect(html).toContain("CSV line range");
    expect(html).toContain("periodic accuracy audits");
  });

  it("has no em-dashes in any locale", async () => {
    for (const locale of ["en", "es", "zh-CN"] as const) {
      expect(await render(locale)).not.toContain("—");
    }
  });

  it("is translated for Chinese visitors", async () => {
    const html = await render("zh-CN");
    expect(html).toContain("关于 Madgrades");
    expect(html).toContain("贡献者");
    expect(html).toContain("数据与准确性");
    expect(html).toContain("端到端数据溯源");
    expect(html).toContain("核查与报错");
  });

  it("is translated for Spanish visitors", async () => {
    const html = await render("es");
    expect(html).toContain("Colaboradores");
    expect(html).toContain("Escribir a hello@madgrades.com");
    expect(html).toContain("Trazabilidad de origen");
    expect(html).toContain("Auditorías y reporte de errores");
  });
});
