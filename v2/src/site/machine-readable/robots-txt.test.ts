import { describe, expect, it } from "vitest";
import {
  answerCrawlers,
  disallowedPaths,
  instructorPages,
  robotsTxt,
  searchCrawlers,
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
  /** The paths a group may not fetch. */
  const disallowedIn = (group: ReturnType<typeof groups>[number] | undefined) =>
    group?.rules.filter(([f]) => f === "disallow").map(([, path]) => path);

  it("names each crawler in exactly one group", () => {
    const agents = groups(text).flatMap((group) => group.agents);
    expect(new Set(agents).size).toBe(agents.length);
    expect(groups(text)).toHaveLength(3);
  });

  it("lets search engines crawl instructor pages, to see their noindex", () => {
    const [everyone, search] = groups(text);
    expect(search?.agents).toEqual([
      "Googlebot",
      "Bingbot",
      "Applebot",
      "DuckDuckBot",
    ]);
    expect(search?.agents).toEqual([...searchCrawlers]);
    expect(disallowedIn(search)).not.toContain(instructorPages);
    // A crawler follows only its own group, so every other rule is repeated.
    expect(search?.rules).toEqual(
      everyone?.rules.filter(([, path]) => path !== instructorPages),
    );
  });

  it("lets every other crawler but AI training read the rest", () => {
    const [group] = groups(text);
    expect(group?.agents).toEqual(["*", ...answerCrawlers]);
    for (const bot of [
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
    const [, , training, ...others] = groups(text);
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
      expect([...searchCrawlers, ...answerCrawlers]).not.toContain(bot);
    }
  });

  it("signals search and AI input yes, AI training no", () => {
    for (const group of groups(text).slice(0, 2)) {
      expect(group.rules).toContainEqual([
        "content-signal",
        "search=yes, ai-input=yes, ai-train=no",
      ]);
    }
  });

  it("disallows non-page paths, instructor pages, and filter/rollout query traps", () => {
    const disallowed = disallowedIn(groups(text)[0]);
    expect(disallowed).toEqual([...disallowedPaths, instructorPages]);
    expect(disallowed?.some((path) => "/instructors/1".startsWith(path))).toBe(
      true,
    );
    expect(disallowed).toContain("/*?variant=");
    expect(disallowed).toContain("/*?instructorId=");
    expect(disallowed).toContain("/*?termCode=");
    expect(disallowed).toContain("/*?compare=");
    for (const page of [
      "/",
      "/courses/x",
      "/courses/x.md",
      "/subjects/266",
      "/instructors",
      "/search",
      "/explore/course",
      "/about",
      "/llms.txt",
    ]) {
      expect(disallowed?.some((path) => page.startsWith(path))).toBe(false);
    }
  });

  it("asks for no more than a page a second, the site's per-visitor rate", () => {
    for (const group of groups(text).slice(0, 2)) {
      expect(group.rules).toContainEqual(["crawl-delay", "1"]);
    }
  });

  it("points to the sitemap and llms.txt on the same host", () => {
    expect(text).toContain(`\nSitemap: ${origin}/sitemap.xml\n`);
    expect(text).toContain(`${origin}/llms.txt`);
  });
});
