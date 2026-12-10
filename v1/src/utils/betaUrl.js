export const BETA_ORIGIN = "https://beta.madgrades.com";

/**
 * Build the equivalent beta.madgrades.com URL for the current v1 route,
 * preserving pathname, search query, and hash where v2 has a matching page.
 */
export function buildBetaUrl(pathname = "/", search = "", hash = "") {
  const cleanPath =
    typeof pathname === "string" && pathname.startsWith("/") ? pathname : "/";
  if (cleanPath === "/toggle_dev") {
    return `${BETA_ORIGIN}/`;
  }
  const cleanSearch = typeof search === "string" ? search : "";
  const cleanHash = typeof hash === "string" ? hash : "";
  return `${BETA_ORIGIN}${cleanPath}${cleanSearch}${cleanHash}`;
}
