/**
 * Search and answer crawlers, named so their operators see them welcomed
 * by name. The `*` group already lets every crawler in; a crawler that
 * finds its own name follows that group instead, so every name shares the
 * same rules.
 */
export const namedCrawlers = [
  "Googlebot",
  "Bingbot",
  "Applebot",
  "DuckDuckBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
] as const;

/**
 * Crawlers and robots.txt tokens whose job is collecting AI training data.
 * The owner disallowed AI training (2026-12-08), so they get their own
 * group that disallows everything. ClaudeBot is Anthropic's training
 * crawler; its search and answer agents are Claude-SearchBot and
 * Claude-User above. anthropic-ai is its older training token.
 */
export const trainingCrawlers = [
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bytespider",
  "meta-externalagent",
  "Meta-ExternalFetcher",
  "FacebookBot",
  "Amazonbot",
  "Diffbot",
  "PetalBot",
  "cohere-ai",
  "cohere-training-data-crawler",
  "AI2Bot",
  "Timpibot",
  "Omgilibot",
] as const;

/**
 * Paths that are excluded from crawlers: preference switches set a cookie
 * and redirect, search suggestions are JSON for the browser, instructor
 * pages are excluded from indexing, and rollout/filter/compare query params
 * would otherwise create a combinatorial spider trap on every course page.
 */
export const disallowedPaths = [
  "/lang",
  "/timeframe",
  "/suggest/",
  "/instructors/",
  "/*?variant=",
  "/*&variant=",
  "/*?instructorId=",
  "/*&instructorId=",
  "/*?termCode=",
  "/*&termCode=",
  "/*?compare=",
  "/*&compare=",
] as const;

/**
 * The site's robots.txt: every page is open to search engines and AI
 * assistants, and closed to AI training crawlers. The crawl delay matches what one visitor may load (a page a
 * second, docs/DEPLOYMENT.md "Crawlers"), so a crawler that honors it is
 * never answered 429.
 */
export function robotsTxt(origin: string): string {
  return [
    "# Madgrades: UW-Madison grade distributions by course, instructor and subject.",
    "# Search engines and AI assistants may crawl, index and quote every page.",
    "# AI training is not allowed.",
    `# A guide for language models: ${origin}/llms.txt`,
    "",
    "User-agent: *",
    ...namedCrawlers.map((name) => `User-agent: ${name}`),
    "Allow: /",
    ...disallowedPaths.map((path) => `Disallow: ${path}`),
    "Crawl-delay: 1",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "",
    ...trainingCrawlers.map((name) => `User-agent: ${name}`),
    "Disallow: /",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}
