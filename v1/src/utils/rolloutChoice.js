/**
 * The v2 rollout on madgrades.com: the front door (Madgrades/dockerfiles)
 * serves this app as the classic variant and v2 as the new one at the same
 * URLs, and `?variant=new` or `?variant=classic` sets a visitor's choice in
 * the `mg_variant` cookie. The invite under the header and, for a visitor who
 * chose classic, the footer offer the new variant at the same page.
 */

function hasChoice(cookie, variant) {
  return cookie
    .split(";")
    .some((pair) => pair.trim() === `mg_variant=${variant}`);
}

/** Whether the cookie string says the visitor chose classic. */
export function choseClassic(cookie) {
  return hasChoice(cookie, "classic");
}

/** Whether the cookie string says the visitor chose the new variant. */
export function choseNew(cookie) {
  return hasChoice(cookie, "new");
}

/** The same page with `variant=new`, keeping the page's own parameters. */
export function newChoiceHref(pathname, search) {
  const params = new URLSearchParams(search);
  params.set("variant", "new");
  return `${pathname}?${params.toString()}`;
}

/**
 * Campaign tags that tell GA on the new variant a visit came from the invite.
 * v2 drops them from the address bar once GA has read them.
 */
const INVITE_CAMPAIGN = [
  ["utm_source", "madgrades.com"],
  ["utm_medium", "beta_invite"],
];

/**
 * The invite's link: the same page with `variant=new`, tagged as the invite,
 * keeping the hash. A path that isn't a plain local one, and the dev toggle
 * page, go to the home page.
 */
export function newInviteHref(pathname, search, hash) {
  const local =
    typeof pathname === "string" &&
    pathname.startsWith("/") &&
    !pathname.startsWith("//") &&
    pathname !== "/toggle_dev";
  const params = new URLSearchParams(local ? search : "");
  for (const [name, value] of INVITE_CAMPAIGN) {
    params.set(name, value);
  }
  const href = newChoiceHref(local ? pathname : "/", `?${params.toString()}`);
  return local && typeof hash === "string" ? `${href}${hash}` : href;
}
