import { describe, expect, it } from "vitest";
import { apiDocsUrl, llmsTxt, mcpDocsUrl, mcpUrl } from "./llms-txt.ts";

const origin = "https://staging.madgrades.com";

describe("llmsTxt", () => {
  const none = { majors: false, requisites: false, catalogTags: false };
  const text = llmsTxt(origin, none);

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

  it("names a feature's pages only once it is launched", () => {
    const patterns = {
      majors: `${origin}/majors`,
      requisites: `${origin}/courses/{code}/prerequisites`,
      catalogTags: `${origin}/search?designation={slug}`,
    } as const;
    for (const [feature, pattern] of Object.entries(patterns)) {
      expect(text).not.toContain(pattern);
      const launched = llmsTxt(origin, { ...none, [feature]: true });
      expect(launched).toContain(pattern);
      // One more line under Pages, and nothing else.
      expect(launched.split("\n")).toHaveLength(text.split("\n").length + 1);
      expect(launched.split("\n").filter((l) => !text.includes(l))).toEqual([
        expect.stringMatching(/^- /),
      ]);
    }
  });

  it("has no em-dashes", () => {
    const all = { majors: true, requisites: true, catalogTags: true };
    expect(llmsTxt(origin, all)).not.toContain("\u2014");
  });
});
