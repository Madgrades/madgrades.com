/**
 * Search engines. They get a group of their own, because they alone may
 * crawl instructor pages: those carry `noindex`, and a search engine that
 * may not fetch a page can't see that, and can still list its bare URL. A
 * crawler follows only the group that names it, so the group repeats every
 * other rule.
 */
export const searchCrawlers = [
  "Googlebot",
  "Bingbot",
  "Applebot",
  "DuckDuckBot",
] as const;

/**
 * AI search and answer crawlers, named so their operators see them welcomed
 * by name. They share the `*` group's rules.
 */
export const answerCrawlers = [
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
 * Paths no crawler may fetch: preference switches set a cookie and redirect,
 * search suggestions are JSON for the browser, and rollout/filter/compare
 * query params would otherwise create a combinatorial spider trap on every
 * course page. On /search a list with one parameter, such as a page of all
 * courses or one catalog tag's list, stays open and any combination is
 * closed: the tags' lists alone combine with levels and terms into about
 * 15,000 addresses. Every course with grades is in the sitemap.
 */
export const disallowedPaths = [
  "/lang",
  "/timeframe",
  "/suggest/",
  "/*?variant=",
  "/*&variant=",
  "/*?instructorId=",
  "/*&instructorId=",
  "/*?termCode=",
  "/*&termCode=",
  "/*?compare=",
  "/*&compare=",
  "/*?compareWith=",
  "/*&compareWith=",
  "/*?start=",
  "/*&start=",
  "/search?*&",
] as const;

/**
 * Each instructor's page, for every crawler but the search engines: it is
 * out of search results, so crawling the many thousands of them would only
 * be load. The `/instructors` list, without the slash, stays open.
 */
export const instructorPages = "/instructors/";

/**
 * A group of crawlers that may read the site, except `disallowed`. The crawl
 * delay matches what one visitor may load (a page a second,
 * docs/DEPLOYMENT.md "Crawlers"), so a crawler that honors it is never
 * answered 429.
 */
function openGroup(
  crawlers: readonly string[],
  disallowed: readonly string[],
): string[] {
  return [
    ...crawlers.map((name) => `User-agent: ${name}`),
    "Allow: /",
    ...disallowed.map((path) => `Disallow: ${path}`),
    "Crawl-delay: 1",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "",
  ];
}

/**
 * The site's robots.txt: open to search engines and AI assistants, with
 * instructor pages for search engines only, and closed to AI training
 * crawlers.
 */
export function robotsTxt(origin: string): string {
  return [
    "# Madgrades: UW-Madison grade distributions by course, instructor and subject.",
    "# Search engines and AI assistants may crawl, index and quote the pages allowed below.",
    "# Search engines may crawl instructor pages only to see that they are noindex.",
    "# AI training is not allowed.",
    `# A guide for language models: ${origin}/llms.txt`,
    "",
    ...openGroup(
      ["*", ...answerCrawlers],
      [...disallowedPaths, instructorPages],
    ),
    ...openGroup(searchCrawlers, disallowedPaths),
    ...trainingCrawlers.map((name) => `User-agent: ${name}`),
    "Disallow: /",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}
