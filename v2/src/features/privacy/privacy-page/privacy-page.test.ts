import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../../i18n/i18n.ts";
import PrivacyPage from "./privacy-page.astro";

async function render(locale: RenderLocale): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () => container.renderToString(PrivacyPage));
}

describe("PrivacyPage", () => {
  it("renders the privacy policy heading, contact email, and key disclosures", async () => {
    const html = await render("en");
    expect(html).toContain("<h1");
    expect(html).toContain("Privacy Policy");
    expect(html).toContain('href="mailto:hello@madgrades.com"');
    expect(html).toContain("We do not sell your personal information.");
    expect(html).toContain("never see the rest of your conversation");
    expect(html).toContain('href="https://tools.google.com/dlpage/gaoptout"');
    expect(html).toContain('href="https://adssettings.google.com"');
    expect(html).toContain('href="https://www.aboutads.info"');
    expect(html).toContain(
      'href="https://policies.google.com/technologies/partner-sites"',
    );
  });

  it("has no em-dashes or draft placeholders", async () => {
    const html = await render("en");
    expect(html).not.toContain("—");
    expect(html).not.toContain("[CONFIRM");
    expect(html).not.toContain("[DATE]");
  });

  it("is translated for Spanish and Chinese visitors", async () => {
    const es = await render("es");
    expect(es).toContain("Política de privacidad");
    expect(es).toContain("hello@madgrades.com");

    const zh = await render("zh-CN");
    expect(zh).toContain("隐私政策");
    expect(zh).toContain("hello@madgrades.com");
  });
});
