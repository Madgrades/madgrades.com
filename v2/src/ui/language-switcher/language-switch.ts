import type { Locale } from "../../i18n/locale.ts";

/** The endpoint that saves a language choice and sends the visitor back. */
export const languageSwitchPath = "/lang";

/** The link that switches to `locale` and returns to `current` (path and query). */
export function languageSwitchHref(locale: Locale, current: URL): string {
  const params = new URLSearchParams({
    to: locale,
    back: `${current.pathname}${current.search}`,
  });
  return `${languageSwitchPath}?${params.toString()}`;
}

/**
 * Where a switch request sends the visitor: back to the page it came from,
 * on this site only, so the endpoint can't redirect anywhere else.
 */
export function returnPath(back: string | null): string {
  const base = "https://madgrades.invalid";
  if (back?.startsWith("/") !== true) {
    return "/";
  }
  const url = new URL(back, base);
  return url.origin === base ? `${url.pathname}${url.search}` : "/";
}
