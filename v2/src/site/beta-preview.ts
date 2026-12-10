/**
 * Public beta preview routing for `beta.madgrades.com`.
 *
 * The beta bar shows only on `beta.madgrades.com` (and locally with `?beta=1`
 * for development and tests). Production (`madgrades.com`) and internal
 * staging (`staging.madgrades.com`) never show beta chrome.
 */

export const betaHostname = "beta.madgrades.com";
export const classicOrigin = "https://madgrades.com";
export const betaFeedbackHref =
  "mailto:hello@madgrades.com?subject=Madgrades%20Beta%20Feedback";

const localPreviewHosts = new Set(["localhost", "127.0.0.1"]);

/**
 * Whether this request should render the public beta preview bar.
 *
 * Only `beta.madgrades.com` enables it unconditionally. Local hosts and dev
 * builds also accept `?beta=1` so developers and hermetic e2e specs can
 * inspect and test the beta bar without touching production or staging.
 */
export function isBetaPreview(url: URL, isDev: boolean): boolean {
  const host = url.hostname.toLowerCase();
  if (host === betaHostname) {
    return true;
  }
  if (isDev || localPreviewHosts.has(host)) {
    return url.searchParams.get("beta") === "1";
  }
  return false;
}

/**
 * The equivalent URL on classic `madgrades.com` for the current page,
 * preserving path and query parameters while stripping the local `?beta` flag.
 */
export function classicSiteUrl(url: URL): string {
  const target = new URL(url.pathname + url.search, classicOrigin);
  target.searchParams.delete("beta");
  return target.href;
}
