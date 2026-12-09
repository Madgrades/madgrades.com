/**
 * The languages visitors can pick, and how a request picks one: a saved
 * choice in the `lang` cookie first, then the browser's Accept-Language,
 * then English. URLs never carry the language, so they match today's site.
 */
export type Locale = "en" | "es" | "zh-CN";

export const defaultLocale: Locale = "en";

/** Every locale, each named in its own language for the switcher. */
export const locales: readonly { locale: Locale; name: string }[] = [
  { locale: "en", name: "English" },
  { locale: "es", name: "Español" },
  { locale: "zh-CN", name: "简体中文" },
];

/** The cookie that keeps a visitor's explicit choice. */
export const localeCookie = "lang";

/** A year, in seconds, for the cookie's Max-Age. */
export const localeCookieMaxAge = 60 * 60 * 24 * 365;

/** A locale named exactly as the site writes it, or undefined. */
export function parseLocale(
  value: string | null | undefined,
): Locale | undefined {
  return locales.find((l) => l.locale === value)?.locale;
}

/**
 * The supported locale for one language tag: Simplified Chinese for `zh`,
 * `zh-CN` and `zh-Hans` (with any region), English for `en` and `*`, and
 * undefined for anything else, so the next preference gets its turn.
 */
function localeForTag(tag: string): Locale | undefined {
  const parts = tag.toLowerCase().split("-");
  if (parts[0] === "en" || parts[0] === "*") {
    return "en";
  }
  if (parts[0] === "es") {
    return "es";
  }
  if (parts[0] !== "zh") {
    return undefined;
  }
  const next = parts[1];
  return next === undefined || next === "cn" || next === "hans"
    ? "zh-CN"
    : undefined;
}

/**
 * The best supported locale in an Accept-Language header, by quality and
 * then by order, or undefined when it names none of them.
 */
export function localeFromAcceptLanguage(
  header: string | null,
): Locale | undefined {
  if (header === null) {
    return undefined;
  }
  let best: Locale | undefined;
  let bestQuality = 0;
  for (const entry of header.split(",")) {
    const [rawTag = "", ...params] = entry.split(";");
    const tag = rawTag.trim();
    const qParam = params.find((p) => p.trim().startsWith("q="));
    const quality = qParam === undefined ? 1 : Number(qParam.trim().slice(2));
    if (!(quality > bestQuality)) {
      continue;
    }
    const locale = localeForTag(tag);
    if (locale !== undefined) {
      best = locale;
      bestQuality = quality;
    }
  }
  return best;
}

/** The locale a request renders in: the cookie, then the header, then English. */
export function negotiateLocale(
  cookie: string | undefined,
  acceptLanguage: string | null,
): Locale {
  return (
    parseLocale(cookie) ??
    localeFromAcceptLanguage(acceptLanguage) ??
    defaultLocale
  );
}
