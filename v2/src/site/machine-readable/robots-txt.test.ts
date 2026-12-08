import { describe, expect, it } from "vitest";
import { disallowedPaths, namedCrawlers, robotsTxt } from "./robots-txt.ts";

const origin = "https://staging.madgrades.com";

/** The groups of a robots.txt: user agents and their rules (RFC 9309). */
function groups(text: string) {
  const result: { agents: string[]; rules: [string, string][] }[] = [];
  let inAgents = false;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/#.*/, "").trim();
    const match = /^([A-Za-z-]+):\s*(.*)$/.exec(line);
    if (match === null) {
      continue;
    }
    const [, field = "", value = ""] = match;
    if (field.toLowerCase() === "user-agent") {
      if (!inAgents) {
        result.push({ agents: [], rules: [] });
      }
      result.at(-1)?.agents.push(value);
      inAgents = true;
    } else {
      result.at(-1)?.rules.push([field.toLowerCase(), value]);
      inAgents = false;
    }
  }
  return result;
}

describe("robotsTxt", () => {
  const text = robotsTxt(origin);

  it("lets every crawler, AI assistants included, read every page", () => {
    const [group, ...others] = groups(text);
    expect(others).toEqual([]);
    expect(group?.agents).toEqual(["*", ...namedCrawlers]);
    for (const bot of [
      "GPTBot",
      "ClaudeBot",
      "Claude-User",
      "PerplexityBot",
      "Google-Extended",
      "OAI-SearchBot",
      "ChatGPT-User",
    ]) {
      expect(group?.agents).toContain(bot);
    }
    expect(group?.rules).toContainEqual(["allow", "/"]);
  });

  it("disallows only paths that are not pages", () => {
    const disallowed = groups(text)[0]?.rules.filter(([f]) => f === "disallow");
    expect(disallowed?.map(([, path]) => path)).toEqual([...disallowedPaths]);
    for (const page of [
      "/",
      "/courses/x",
      "/courses/x.md",
      "/instructors/1",
      "/subjects/266",
      "/search",
      "/explore/course",
      "/about",
      "/llms.txt",
    ]) {
      expect(disallowed?.some(([, path]) => page.startsWith(path))).toBe(false);
    }
  });

  it("asks for no more than a page a second, the site's per-visitor rate", () => {
    expect(text).toContain("\nCrawl-delay: 1\n");
  });

  it("points to the sitemap and llms.txt on the same host", () => {
    expect(text).toContain(`\nSitemap: ${origin}/sitemap.xml\n`);
    expect(text).toContain(`${origin}/llms.txt`);
  });
});
