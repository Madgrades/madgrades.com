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

  it("separates the MCP link from its button, so crawlers don't join them", async () => {
    const html = await render("en");
    const text = html.replace(/<[^>]*>/g, "");
    expect(text).toMatch(new RegExp(`${mcpUrl}\\s+Copy`));
  });

  it("leads with the heading, then the link, then the setup steps", async () => {
    const html = await render("en");
    const h1 = html.indexOf("<h1");
    const link = html.indexOf("data-copy-target");
    const setup = html.indexOf("Set it up in your assistant");
    const examples = html.indexOf("Ask things like");
    expect(h1).toBeGreaterThanOrEqual(0);
    expect(link).toBeGreaterThan(h1);
    expect(setup).toBeGreaterThan(link);
    expect(examples).toBeGreaterThan(setup);
  });

  it("walks through Claude, ChatGPT, Google Gemini, and Grok without Groq", async () => {
    const html = await render("en");
    expect(html).toContain("Choose Add custom connector.");
    expect(html).toContain("Under Advanced, turn on Developer mode.");
    expect(html).toContain('href="https://claude.ai"');
    expect(html).toContain('href="https://chatgpt.com"');
    expect(html).toContain('href="https://gemini.google.com"');
    expect(html).toContain("Go to Settings, then Connected Apps.");
    expect(html).toContain("Gemini CLI");
    expect(html).toContain('href="https://grok.com/connectors"');
    expect(html).toContain("Choose New Connector, then Custom.");
    expect(html).not.toContain("Groq");
  });

  it("ends the Gemini steps by telling people to @mention Madgrades", async () => {
    // Gemini only calls a custom app's tools reliably when the chat names it
    // with @, so the last step before the CLI note has to say so.
    const html = await render("en");
    const addApp = html.indexOf("Under Custom apps, choose Add a custom app.");
    const mention = html.indexOf(
      "In a chat, type @ and pick Madgrades. Then ask away.</li>",
    );
    const cliNote = html.indexOf("Using Gemini CLI?");
    expect(addApp).toBeGreaterThanOrEqual(0);
    expect(mention).toBeGreaterThan(addApp);
    expect(cliNote).toBeGreaterThan(mention);
    expect(html.slice(mention, cliNote)).toMatch(/^[^<]*<\/li>\s*<\/ol>/);
  });

  it("links the developer docs and says where the data comes from", async () => {
    const html = await render("en");
    expect(html).toContain(`href="${mcpDocsUrl}"`);
    expect(html).toContain(`href="${apiDocsUrl}"`);
    expect(html).toContain('href="https://registrar.wisc.edu/grade-reports/"');
    expect(html).toContain('href="/about#data"');
  });

  it("shows student-driven example questions", async () => {
    const html = await render("en");
    expect(html).toContain(
      "Compare my planned fall schedule: COMP SCI 300, MATH 222, and STAT 302.",
    );
    expect(html).toContain(
      "How have grades in ECON 101 changed over the years?",
    );
    expect(html).not.toContain("highest grades");
    expect(html).not.toContain("highest GPA");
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
