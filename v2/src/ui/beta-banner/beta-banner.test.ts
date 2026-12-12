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
  it("renders the beta badge, classic link, and feedback mailto", async () => {
    const html = await render("en", "https://madgrades.com/courses/gxsj");
    expect(html).toContain("Beta");
    expect(html).toContain("Previewing the new Madgrades");
    expect(html).toContain('href="https://madgrades.com/courses/gxsj"');
    expect(html).toMatch(
      /<a[^>]*href="https:\/\/madgrades\.com\/courses\/gxsj"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
    );
    expect(html).toContain("Use classic Madgrades");
    expect(html).toContain('href="mailto:hello@madgrades.com?subject=');
    expect(html).toContain("Send feedback");
  });

  it("renders short phone labels beside the long desktop ones", async () => {
    const html = await render("en", "https://madgrades.com/");
    expect(html).toMatch(/class="beta-short[^"]*"[^>]*>Classic</);
    expect(html).toMatch(/class="beta-short[^"]*"[^>]*>Feedback</);
    expect(html).toMatch(/class="beta-long[^"]*"[^>]*>Use classic Madgrades</);
    expect(html).toMatch(/class="beta-long[^"]*"[^>]*>Send feedback</);
  });

  it("renders translated copy for Spanish and Simplified Chinese", async () => {
    const es = await render("es", "https://madgrades.com/");
    expect(es).toContain("Usar Madgrades clásico");
    expect(es).toContain("Enviar comentarios");
    expect(es).toContain("Clásico");

    const zh = await render("zh-CN", "https://madgrades.com/");
    expect(zh).toContain("使用经典版 Madgrades");
    expect(zh).toContain("发送反馈");
    expect(zh).toContain("经典版");
  });
});

describe("BetaBanner for the rollout", () => {
  async function renderRollout(
    locale: RenderLocale,
    classicHref: string,
  ): Promise<string> {
    const container = await AstroContainer.create();
    return withLocale(locale, () =>
      container.renderToString(BetaBanner, {
        props: { kind: "rollout", classicHref },
      }),
    );
  }

  it("is the beta bar with a same-tab classic link that switches the visitor", async () => {
    const html = await renderRollout("en", "/courses/gxsj?variant=classic");
    expect(html).toMatch(/<aside[^>]*data-rollout-banner/);
    expect(html).not.toContain("data-beta-banner");
    expect(html).toMatch(/class="beta-pill[^"]*"[^>]*>New</);
    expect(html).toMatch(/You(?:'|&#39;)re trying the new Madgrades/);
    const classic =
      /<a[^>]*href="\/courses\/gxsj\?variant=classic"[^>]*>([\s\S]*?)<\/a>/.exec(
        html,
      );
    expect(classic?.[0]).toContain("data-rollout-classic");
    expect(classic?.[0]).not.toContain("target=");
    expect(classic?.[1]).toMatch(
      /class="beta-long[^"]*"[^>]*>Use classic Madgrades</,
    );
    expect(classic?.[1]).toMatch(/class="beta-short[^"]*"[^>]*>Classic</);
    expect(classic?.[1]).not.toContain("<svg");
    expect(html).toContain('href="mailto:hello@madgrades.com?subject=');
    expect(html).toContain("Send feedback");
  });

  it("renders translated copy for Spanish and Simplified Chinese", async () => {
    const es = await renderRollout("es", "/?variant=classic");
    expect(es).toContain("Estás probando el nuevo Madgrades");
    expect(es).toContain("Usar Madgrades clásico");
    expect(es).toContain("Nuevo");
    const zh = await renderRollout("zh-CN", "/?variant=classic");
    expect(zh).toContain("你正在试用新版 Madgrades");
    expect(zh).toContain("使用经典版 Madgrades");
  });
});

describe("BetaBanner's x", () => {
  it("is a labelled button that hides the bar", async () => {
    const html = await render("en", "https://madgrades.com/");
    expect(html).toMatch(
      /<button[^>]*type="button"[^>]*aria-label="Hide this bar"[^>]*data-bar-dismiss/,
    );
  });
});
