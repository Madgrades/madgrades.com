import { i18n, type MessageDescriptor } from "@lingui/core";
import { messages as en } from "./locales/en/messages.ts";
import { messages as pseudo } from "./locales/pseudo/messages.ts";

/** The locales the site renders in. `pseudo` shows text that skipped i18n. */
export type Locale = "en" | "pseudo";

i18n.load({ en, pseudo });
i18n.activate("en");

/**
 * The one i18n instance, for .astro files and islands alike. Messages are
 * descriptors from `*.messages.ts` files; see lingui.config.ts.
 */
export { i18n };

/** Translates a message descriptor with its named values. */
export function t(
  descriptor: MessageDescriptor,
  values?: Record<string, unknown>,
): string {
  return i18n._(values === undefined ? descriptor : { ...descriptor, values });
}

/** Switches the active locale; only `?lang=pseudo` in development uses it. */
export function activateLocale(locale: Locale): void {
  if (i18n.locale !== locale) {
    i18n.activate(locale);
  }
}
