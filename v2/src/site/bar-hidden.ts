/**
 * The beta and rollout bars' x: hides the bar for 30 days in this browser.
 * page-layout.astro's head script reads the same key before first paint
 * and sets `data-bar-hidden` on <html>, which hides the bar, so a dismissed
 * bar never flashes. It lives in localStorage, not a cookie, because the
 * beta's edge cache shares one rendered page among visitors
 * (docs/DEPLOYMENT.md, "Edge cache"): the server can't render per visitor.
 */

export const barHiddenKey = "madgrades-bar-hidden";

/** How long a dismissal lasts. */
export const barHiddenMs = 30 * 24 * 60 * 60 * 1000;

/** Hides the bar now and remembers it. */
export function hideBar(window: Window): void {
  window.document.documentElement.dataset.barHidden = "";
  try {
    window.localStorage.setItem(barHiddenKey, String(Date.now()));
  } catch {
    // Storage blocked (a private window): hidden for this page only.
  }
}
