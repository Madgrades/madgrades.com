import { describe, expect, it } from "vitest";
import {
  disallowedPaths,
  namedCrawlers,
  robotsTxt,
  trainingCrawlers,
} from "./robots-txt.ts";

const origin = "https://staging.madgrades.com";

/**
 * The groups of a robots.txt: user agents and their rules (RFC 9309).
 * Sitemap lines belong to no group, so they are left out.
 */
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
    if (field.toLowerCase() === "sitemap") {
      continue;
    }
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

  it("lets search engines and AI assistants read every page", () => {
    const [group] = groups(text);
    expect(group?.agents).toEqual(["*", ...namedCrawlers]);
    for (const bot of [
      "Googlebot",
      "Bingbot",
      "OAI-SearchBot",
      "ChatGPT-User",
      "Claude-SearchBot",
      "Claude-User",
      "PerplexityBot",
      "Perplexity-User",
    ]) {
      expect(group?.agents).toContain(bot);
    }
    expect(group?.rules).toContainEqual(["allow", "/"]);
  });

  it("keeps AI training crawlers out of every page", () => {
    const [, training, ...others] = groups(text);
    expect(others).toEqual([]);
    expect(training?.agents).toEqual([...trainingCrawlers]);
    expect(training?.rules).toEqual([["disallow", "/"]]);
    for (const bot of [
      "GPTBot",
      "ClaudeBot",
      "anthropic-ai",
      "Google-Extended",
      "Applebot-Extended",
      "CCBot",
      "Bytespider",
      "meta-externalagent",
      "Meta-ExternalFetcher",
      "Amazonbot",
    ]) {
      expect(training?.agents).toContain(bot);
      expect(namedCrawlers).not.toContain(bot);
    }
  });

  it("signals search and AI input yes, AI training no", () => {
    expect(text).toContain(
      "\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n",
    );
  });

  it("disallows non-page paths, instructor pages, and filter/rollout query traps", () => {
    const disallowed = groups(text)[0]?.rules.filter(([f]) => f === "disallow");
    expect(disallowed?.map(([, path]) => path)).toEqual([...disallowedPaths]);
    expect(
      disallowed?.some(([, path]) => "/instructors/1".startsWith(path)),
    ).toBe(true);
    expect(disallowed?.map(([, path]) => path)).toContain("/*?variant=");
    expect(disallowed?.map(([, path]) => path)).toContain("/*?instructorId=");
    expect(disallowed?.map(([, path]) => path)).toContain("/*?termCode=");
    expect(disallowed?.map(([, path]) => path)).toContain("/*?compare=");
    for (const page of [
      "/",
      "/courses/x",
      "/courses/x.md",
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
