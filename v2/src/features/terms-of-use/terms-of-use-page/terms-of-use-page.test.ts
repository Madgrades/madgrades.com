import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../../i18n/i18n.ts";
import TermsOfUsePage from "./terms-of-use-page.astro";

async function render(locale: RenderLocale): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () => container.renderToString(TermsOfUsePage));
}

describe("TermsOfUsePage", () => {
  // Course and instructor pages link to #corrections.
  it.each([
    ["en", "No warranty"],
    ["es", "Sin garantía"],
    ["zh-CN", "不作担保"],
  ] as const)("says how to get a mistake fixed in %s", async (locale, text) => {
    const html = await render(locale);
    expect(html).toContain('id="corrections"');
    expect(html).toContain('href="mailto:hello@madgrades.com"');
    expect(html).toContain(text);
  });
});
