/**
 * Whether a request may change anything: reads (GET, HEAD, OPTIONS) always
 * may; anything else only with an Origin header naming this site, so
 * another site's page can't post a form here (CSRF), such as one that
 * turns on a visitor's experiments. Astro's own `checkOrigin` compares
 * against the request URL, which behind the proxy is `localhost:<port>`
 * (docs/DECISIONS.md, "The deployment, not the request, says which site
 * it is"), so it refused every real form; this compares against
 * SITE_ORIGIN instead.
 */
export function allowsChange(
  method: string,
  origin: string | null,
  siteOrigin: string,
): boolean {
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  if (origin === null) {
    return false;
  }
  return URL.parse(origin)?.origin === URL.parse(siteOrigin)?.origin;
}
