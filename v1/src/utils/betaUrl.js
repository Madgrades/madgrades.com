export const BETA_ORIGIN = "https://beta.madgrades.com";

/**
 * Campaign tags that tell GA on the beta a visit came from this invite.
 * v2 drops them from the address bar once GA has read them.
 */
const INVITE_CAMPAIGN = "utm_source=madgrades.com&utm_medium=beta_invite";

/**
 * Build the equivalent beta.madgrades.com URL for the current v1 route,
 * preserving pathname, search query, and hash where v2 has a matching page,
 * and tagging it with the invite's campaign.
 */
export function buildBetaUrl(pathname = "/", search = "", hash = "") {
  const cleanPath =
    typeof pathname === "string" && pathname.startsWith("/") ? pathname : "/";
  if (cleanPath === "/toggle_dev") {
    return `${BETA_ORIGIN}/?${INVITE_CAMPAIGN}`;
  }
  const query =
    typeof search === "string" && search.length > 1 ? search.slice(1) : "";
  const cleanHash = typeof hash === "string" ? hash : "";
  const tagged = query === "" ? INVITE_CAMPAIGN : `${query}&${INVITE_CAMPAIGN}`;
  return `${BETA_ORIGIN}${cleanPath}?${tagged}${cleanHash}`;
}
