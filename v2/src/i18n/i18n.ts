import { AsyncLocalStorage } from "node:async_hooks";
import { setupI18n, type I18n, type MessageDescriptor } from "@lingui/core";
import { messages as en } from "./locales/en/messages.ts";
import { messages as es } from "./locales/es/messages.ts";
import { messages as pseudo } from "./locales/pseudo/messages.ts";
import { messages as zhCN } from "./locales/zh-CN/messages.ts";
import { setLocaleSource } from "./format.ts";
import { defaultLocale, type Locale } from "./locale.ts";

/**
 * A locale the server renders in: a visitor's language, or `pseudo`, which
 * shows text that skipped i18n (development only, `?lang=pseudo`).
 */
export type RenderLocale = Locale | "pseudo";

// One activated instance per locale, built once at startup, so a request
// only picks one and never loads a catalog.
function instance(locale: RenderLocale, messages: typeof en): I18n {
  return setupI18n({ locale, messages: { [locale]: messages } });
}
const instances: Record<RenderLocale, I18n> = {
  en: instance("en", en),
  es: instance("es", es),
  "zh-CN": instance("zh-CN", zhCN),
  pseudo: instance("pseudo", pseudo),
};

// Requests render concurrently and await the API midway, so the locale is
// per request (async context), never a global that another request flips.
const requestLocale = new AsyncLocalStorage<RenderLocale>();

/** The locale of the request being rendered; English outside one. */
export function currentLocale(): RenderLocale {
  return requestLocale.getStore() ?? defaultLocale;
}

/** Runs `render` with every `t()` and number format inside it in `locale`. */
export function withLocale<T>(locale: RenderLocale, render: () => T): T {
  return requestLocale.run(locale, render);
}

/** The value for `<html lang>`; the pseudo-locale is English underneath. */
export function htmlLang(): Locale {
  const locale = currentLocale();
  return locale === "pseudo" ? "en" : locale;
}

setLocaleSource(htmlLang);

/** Translates a message descriptor with its named values. */
export function t(
  descriptor: MessageDescriptor,
  values?: Record<string, unknown>,
): string {
  return instances[currentLocale()]._(
    values === undefined ? descriptor : { ...descriptor, values },
  );
}
