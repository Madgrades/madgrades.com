import { ApiTiming } from "../../api/server/api-timing.ts";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../i18n/i18n.ts";
import { termName } from "../../i18n/term-name.ts";
import PageLayout from "./page-layout.astro";

async function render(locale: RenderLocale): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () =>
    container.renderToString(PageLayout, {
      partial: false,
      request: new Request("http://localhost:4321/search?query=calc"),
      locals: { look: "parity", apiTiming: new ApiTiming() },
      props: {
        title: "COMP SCI 577",
        description: "",
        active: "courses",
        headerSearch: false,
        chrome: {
          search: { subjects: {}, labels: {} as never },
          updatedTerm: termName({ season: "fall", year: 2025 }),
          uptime: { kind: "up", percent: 99.9 },
          now: new Date("2026-06-15T12:00:00Z"),
        },
      },
    }),
  );
}

describe("PageLayout in Simplified Chinese", () => {
  it("renders the frame in Chinese with the right lang", async () => {
    const html = await render("zh-CN");
    expect(html).toContain('<html lang="zh-CN"');
    expect(html).toMatch(/>\s*课程\s*</);
    expect(html).toContain("课程数据更新至2025年秋季。");
    expect(html).toContain("在线率 99.9%");
    // Course data stays as it is.
    expect(html).toContain("<title>COMP SCI 577 - Madgrades</title>");
  });

  it("offers English as a link back to the same page", async () => {
    const html = await render("zh-CN");
    expect(html).toContain(
      'href="/lang?to=en&amp;back=%2Fsearch%3Fquery%3Dcalc"',
    );
    expect(html).toMatch(
      /<span[^>]*lang="zh-CN"[^>]*aria-current="true"[^>]*>\s*简体中文/,
    );
  });

  it("keeps English for English visitors", async () => {
    const html = await render("en");
    expect(html).toContain('<html lang="en"');
    expect(html).toContain("Courses updated Fall 2025.");
    expect(html).toContain('href="/lang?to=zh-CN&amp;back=');
  });

  it("keeps each render in its own language when they overlap", async () => {
    const [zh, en, zh2] = await Promise.all([
      render("zh-CN"),
      render("en"),
      render("zh-CN"),
    ]);
    expect(zh).toContain('<html lang="zh-CN"');
    expect(zh).not.toContain("Courses updated");
    expect(en).toContain("Courses updated Fall 2025.");
    expect(en).not.toContain("课程数据");
    expect(zh2).toContain("课程数据更新至2025年秋季。");
  });
});
