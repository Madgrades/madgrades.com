import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../i18n/i18n.ts";
import BetaBanner from "./beta-banner.astro";

async function render(
  locale: RenderLocale,
  classicHref: string,
): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () =>
    container.renderToString(BetaBanner, {
      props: { classicHref },
    }),
  );
}

describe("BetaBanner", () => {
  it("renders the beta badge, classic site link, and feedback mailto", async () => {
    const html = await render("en", "https://madgrades.com/courses/gxsj");
    expect(html).toContain("Beta");
    expect(html).toContain("Previewing the new Madgrades");
    expect(html).toContain('href="https://madgrades.com/courses/gxsj"');
    expect(html).toMatch(
      /<a[^>]*href="https:\/\/madgrades\.com\/courses\/gxsj"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
    );
    expect(html).toContain("Back to classic Madgrades");
    expect(html).toContain('href="mailto:hello@madgrades.com?subject=');
    expect(html).toContain("Send feedback");
  });

  it("renders short phone labels beside the long desktop ones", async () => {
    const html = await render("en", "https://madgrades.com/");
    expect(html).toMatch(/class="beta-short[^"]*"[^>]*>Classic site</);
    expect(html).toMatch(/class="beta-short[^"]*"[^>]*>Feedback</);
    expect(html).toMatch(
      /class="beta-long[^"]*"[^>]*>Back to classic Madgrades</,
    );
    expect(html).toMatch(/class="beta-long[^"]*"[^>]*>Send feedback</);
  });

  it("renders translated copy for Spanish and Simplified Chinese", async () => {
    const es = await render("es", "https://madgrades.com/");
    expect(es).toContain("Volver al Madgrades clásico");
    expect(es).toContain("Enviar comentarios");
    expect(es).toContain("Sitio clásico");

    const zh = await render("zh-CN", "https://madgrades.com/");
    expect(zh).toContain("返回旧版 Madgrades");
    expect(zh).toContain("发送反馈");
    expect(zh).toContain("旧版网站");
  });
});
