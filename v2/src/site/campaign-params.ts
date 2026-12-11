/**
 * Campaign tags (`utm_source`, `utm_medium` and the rest) on links into the
 * site, such as the v1 beta invite's. GA reads them once per landing (the
 * page layout hands it the tagged URL); after that they would only leak
 * into share, citation, print and classic-site links, so the site drops
 * them.
 */

function isCampaignParam(name: string): boolean {
  return name.startsWith("utm_");
}

/** A copy of `url` without campaign tags; untagged URLs keep their encoding. */
export function withoutCampaignParams(url: URL): URL {
  const clean = new URL(url);
  const names = [...clean.searchParams.keys()];
  if (!names.some(isCampaignParam)) {
    return clean;
  }
  for (const name of new Set(names.filter(isCampaignParam))) {
    clean.searchParams.delete(name);
  }
  return clean;
}

/**
 * Rewrites a tagged address in place (no new history entry, same state), so
 * code reading `location` and visitors copying the address get the page's
 * own URL.
 */
export function dropCampaignParamsFromAddressBar(
  win: {
    readonly location: { readonly href: string };
    readonly history: Pick<History, "state" | "replaceState">;
  } = window,
): void {
  const current = new URL(win.location.href);
  const clean = withoutCampaignParams(current);
  if (clean.href !== current.href) {
    win.history.replaceState(win.history.state, "", clean.href);
  }
}
