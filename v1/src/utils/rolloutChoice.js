/**
 * The v2 rollout on madgrades.com: the front door (Madgrades/dockerfiles)
 * serves this app as the classic variant and v2 as the new one at the same
 * URLs. A visitor who chose classic from the new variant has the
 * `mg_variant=classic` cookie; for them the footer offers the way back,
 * which is the same page with `variant=new`.
 */

/** Whether the cookie string says the visitor chose classic. */
export function choseClassic(cookie) {
  return cookie
    .split(";")
    .some((pair) => pair.trim() === "mg_variant=classic");
}

/** The same page with `variant=new`, keeping the page's own parameters. */
export function newChoiceHref(pathname, search) {
  const params = new URLSearchParams(search);
  params.set("variant", "new");
  return `${pathname}?${params.toString()}`;
}
