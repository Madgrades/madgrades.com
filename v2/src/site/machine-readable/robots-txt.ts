/**
 * Crawlers named so their operators see them welcomed by name. The `*`
 * group already lets every crawler in; a crawler that finds its own name
 * follows that group instead, so every name shares the same rules.
 */
export const namedCrawlers = [
  "Googlebot",
  "Bingbot",
  "Applebot",
  "DuckDuckBot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
] as const;

/**
 * Paths that are not pages: the language switch sets a cookie and
 * redirects, and the search box's suggestions are JSON for the browser.
 */
export const disallowedPaths = ["/lang", "/suggest/"] as const;

/**
 * The site's robots.txt: every page is open to search engines and AI
 * assistants. The crawl delay matches what one visitor may load (a page a
 * second, docs/DEPLOYMENT.md "Crawlers"), so a crawler that honors it is
 * never answered 429.
 */
export function robotsTxt(origin: string): string {
  return [
    "# Madgrades: UW-Madison grade distributions by course, instructor and subject.",
    "# Search engines and AI assistants may crawl, index and quote every page.",
    `# A guide for language models: ${origin}/llms.txt`,
    "",
    "User-agent: *",
    ...namedCrawlers.map((name) => `User-agent: ${name}`),
    "Allow: /",
    ...disallowedPaths.map((path) => `Disallow: ${path}`),
    "Crawl-delay: 1",
    "Content-Signal: search=yes, ai-input=yes",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}
