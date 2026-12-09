import { describe, expect, it } from "vitest";
import { apiDocsUrl, llmsTxt, mcpDocsUrl, mcpUrl } from "./llms-txt.ts";

const origin = "https://staging.madgrades.com";

describe("llmsTxt", () => {
  const text = llmsTxt(origin);

  it("follows llmstxt.org: a title, a summary quote, then sections", () => {
    const lines = text.split("\n");
    expect(lines[0]).toBe("# Madgrades");
    expect(lines.find((l) => l.startsWith(">"))).toMatch(
      /^> Grade distributions/,
    );
    expect(text.match(/^# /gm)).toHaveLength(1);
    expect(text.match(/^## .+$/gm)).toEqual([
      "## Pages",
      "## Markdown pages",
      "## API and MCP",
      "## Citing",
      "## Optional",
    ]);
  });

  it("says where the data comes from and that it is unofficial", () => {
    expect(text).toContain("Office of the Registrar");
    expect(text).toContain("not affiliated with or endorsed by UW-Madison");
    expect(text).toContain("not an official university record");
  });

  it("gives the URL patterns of course, instructor and subject pages", () => {
    expect(text).toContain(`${origin}/courses/{code}`);
    expect(text).toContain(`${origin}/instructors/{code}`);
    expect(text).toContain(`${origin}/subjects/{code}`);
    expect(text).toContain(`${origin}/courses/{code}.md`);
    expect(text).toContain("Accept: text/markdown");
  });

  it("links the API docs and the MCP server, and says how to cite", () => {
    expect(text).toContain(`](${apiDocsUrl})`);
    expect(text).toContain(mcpUrl);
    expect(text).toContain(`](${mcpDocsUrl})`);
    expect(text).toMatch(/## Citing\n\nCite the page's canonical URL/);
  });

  it("links the setup page for students", () => {
    expect(text).toContain(`](${origin}/ai)`);
  });

  it("has no em-dashes", () => {
    expect(text).not.toContain("\u2014");
  });
});
