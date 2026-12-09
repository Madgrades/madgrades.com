import { describe, expect, it } from "vitest";
import { localeFromAcceptLanguage, negotiateLocale } from "./locale.ts";

describe("localeFromAcceptLanguage", () => {
  it("maps every Simplified Chinese tag to zh-CN", () => {
    for (const tag of ["zh", "zh-CN", "zh-cn", "zh-Hans", "zh-Hans-CN"]) {
      expect(localeFromAcceptLanguage(tag)).toBe("zh-CN");
    }
  });

  it("maps every Spanish tag to es", () => {
    for (const tag of ["es", "es-ES", "es-MX", "es-419"]) {
      expect(localeFromAcceptLanguage(tag)).toBe("es");
    }
  });

  it("leaves other Chinese and other languages to English", () => {
    expect(localeFromAcceptLanguage("zh-TW")).toBeUndefined();
    expect(localeFromAcceptLanguage("zh-Hant-HK")).toBeUndefined();
    expect(localeFromAcceptLanguage("fr-FR, de")).toBeUndefined();
    expect(localeFromAcceptLanguage("en-US")).toBe("en");
    expect(localeFromAcceptLanguage("*")).toBe("en");
    expect(localeFromAcceptLanguage(null)).toBeUndefined();
    expect(localeFromAcceptLanguage("")).toBeUndefined();
  });

  it("follows quality, then order", () => {
    expect(localeFromAcceptLanguage("zh-CN,zh;q=0.9,en;q=0.8")).toBe("zh-CN");
    expect(localeFromAcceptLanguage("en-US,en;q=0.9,zh-CN;q=0.8")).toBe("en");
    expect(localeFromAcceptLanguage("en;q=0.5, zh-CN;q=0.9")).toBe("zh-CN");
    expect(localeFromAcceptLanguage("fr, zh;q=0.7, en;q=0.3")).toBe("zh-CN");
    expect(localeFromAcceptLanguage("zh;q=0, en;q=0.1")).toBe("en");
  });
});

describe("negotiateLocale", () => {
  it("prefers the saved choice over the browser", () => {
    expect(negotiateLocale("en", "zh-CN")).toBe("en");
    expect(negotiateLocale("es", "en-US")).toBe("es");
    expect(negotiateLocale("zh-CN", "en-US")).toBe("zh-CN");
  });

  it("ignores a cookie it doesn't know", () => {
    expect(negotiateLocale("klingon", "zh-Hans")).toBe("zh-CN");
    expect(negotiateLocale("zh", "en")).toBe("en");
  });

  it("falls back to English", () => {
    expect(negotiateLocale(undefined, null)).toBe("en");
    expect(negotiateLocale(undefined, "ja")).toBe("en");
  });
});
