import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../../i18n/i18n.ts";
import {
  apiDocsUrl,
  mcpDocsUrl,
  mcpUrl,
} from "../../../site/machine-readable/llms-txt.ts";
import AiPage from "./ai-page.astro";

async function render(locale: RenderLocale): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () => container.renderToString(AiPage));
}

describe("AiPage", () => {
  it("shows the MCP link with a button that copies it", async () => {
    const html = await render("en");
    expect(html).toMatch(
      new RegExp(`<code[^>]*data-copy-target[^>]*>${mcpUrl}</code>`),
    );
    expect(html).toMatch(
      new RegExp(`<button type="button"[^>]*data-copy="${mcpUrl}"`),
    );
  });

  it("walks through Claude and ChatGPT", async () => {
    const html = await render("en");
    expect(html).toContain("Choose Add custom connector.");
    expect(html).toContain("Under Advanced, turn on Developer mode.");
    expect(html).toContain('href="https://claude.ai"');
    expect(html).toContain('href="https://chatgpt.com"');
  });

  it("links the developer docs and says where the data comes from", async () => {
    const html = await render("en");
    expect(html).toContain(`href="${mcpDocsUrl}"`);
    expect(html).toContain(`href="${apiDocsUrl}"`);
    expect(html).toContain('href="https://registrar.wisc.edu/grade-reports/"');
    expect(html).toContain('href="/about#data"');
  });

  it("has no em-dashes", async () => {
    expect(await render("en")).not.toContain("—");
  });

  it("is translated for Chinese visitors", async () => {
    const html = await render("zh-CN");
    expect(html).toContain("向你的 AI 助手询问成绩");
    expect(html).toContain(mcpUrl);
  });
});
