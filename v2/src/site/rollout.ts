import { classicSiteUrl, type ClassicUrlOptions } from "./beta-preview.ts";

/**
 * Classic opt-out links on madgrades.com: sends visitors to the matching
 * page on `classic.madgrades.com`. Shown on madgrades.com, and locally with
 * `?rollout=1` for development and tests.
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

/** The matching page on `classic.madgrades.com`. */
export function classicChoiceHref(
  url: URL,
  options?: ClassicUrlOptions,
): string {
  return classicSiteUrl(url, options);
}
