/**
 * The v2 rollout on madgrades.com: the front door serves the classic variant
 * (v1) or the new one (this site) at the same URLs, and `?variant=classic`
 * or `?variant=new` there sets a visitor's choice (docs/DEPLOYMENT.md, "The
 * v2 rollout"). The new variant links back to classic only where classic
 * exists: on madgrades.com, and locally with `?rollout=1` for development
 * and tests.
 */

export const rolloutHostname = "madgrades.com";

const localHosts = new Set(["localhost", "127.0.0.1"]);

/** Whether pages offer the visitor the classic variant. */
export function offersClassic(
  siteOrigin: string,
  url: URL,
  isDev: boolean,
): boolean {
  const siteHost = URL.parse(siteOrigin)?.hostname.toLowerCase();
  if (siteHost === rolloutHostname) {
    return true;
  }
  if (isDev || (siteHost !== undefined && localHosts.has(siteHost))) {
    return url.searchParams.get("rollout") === "1";
  }
  return false;
}

/**
 * The same page with `variant=classic`: the front door remembers the choice
 * and loads the page again, without the parameter, from classic.
 */
export function classicChoiceHref(url: URL): string {
  const params = new URLSearchParams(url.search);
  params.delete("rollout");
  params.set("variant", "classic");
  return `${url.pathname}?${params.toString()}`;
}
