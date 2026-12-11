import { describe, expect, it } from "vitest";
import {
  type CacheInput,
  cacheControlFor,
  noStoreCacheControl,
  sharedPageCacheControl,
} from "./cache-control.ts";

const englishPage: CacheInput = {
  method: "GET",
  path: "/courses/abc",
  status: 200,
  contentType: "text/html; charset=utf-8",
  locale: "en",
  setsCookie: false,
  flagged: false,
};

function valueFor(changes: Partial<CacheInput>): string | undefined {
  return cacheControlFor({ ...englishPage, ...changes })?.value;
}

describe("cacheControlFor", () => {
  it("lets the edge keep English pages for 5 minutes", () => {
    expect(sharedPageCacheControl).toBe(
      "public, max-age=0, s-maxage=300, stale-while-revalidate=60",
    );
    for (const path of ["/", "/courses/abc", "/explore/subjects", "/about"]) {
      expect(cacheControlFor({ ...englishPage, path })).toEqual({
        value: sharedPageCacheControl,
        force: false,
      });
    }
    expect(valueFor({ method: "HEAD" })).toBe(sharedPageCacheControl);
  });

  it("never shares a page in another language or non-default timeframe cookie", () => {
    expect(noStoreCacheControl).toBe("private, no-store");
    expect(valueFor({ locale: "zh-CN" })).toBe(noStoreCacheControl);
    expect(valueFor({ locale: "pseudo" })).toBe(noStoreCacheControl);
    expect(valueFor({ timeframe: "5y" })).toBe(noStoreCacheControl);
    expect(valueFor({ timeframe: "10y" })).toBe(noStoreCacheControl);
    expect(valueFor({ timeframe: "all" })).toBe(sharedPageCacheControl);
  });

  it("never stores errors, misses or other methods", () => {
    for (const status of [301, 303, 400, 404, 429, 500, 502, 503]) {
      expect(valueFor({ status })).toBe(noStoreCacheControl);
    }
    expect(valueFor({ method: "POST" })).toBe(noStoreCacheControl);
  });

  it("forces no-store on every answer to a visitor with a flag of their own on", () => {
    expect(cacheControlFor({ ...englishPage, flagged: true })).toEqual({
      value: noStoreCacheControl,
      force: true,
    });
    expect(
      cacheControlFor({
        ...englishPage,
        flagged: true,
        contentType: "application/json",
      }),
    ).toEqual({ value: noStoreCacheControl, force: true });
  });

  it("forces no-store on any response that sets a cookie, and on /lang", () => {
    expect(cacheControlFor({ ...englishPage, setsCookie: true })).toEqual({
      value: noStoreCacheControl,
      force: true,
    });
    expect(
      cacheControlFor({
        ...englishPage,
        setsCookie: true,
        contentType: "application/json",
      }),
    ).toEqual({ value: noStoreCacheControl, force: true });
    expect(
      cacheControlFor({ ...englishPage, path: "/lang", status: 303 }),
    ).toEqual({ value: noStoreCacheControl, force: true });
    expect(
      cacheControlFor({ ...englishPage, path: "/timeframe", status: 303 }),
    ).toEqual({ value: noStoreCacheControl, force: true });
  });

  it("leaves other types to their routes", () => {
    expect(valueFor({ contentType: "application/json" })).toBeUndefined();
    expect(valueFor({ contentType: null })).toBeUndefined();
  });
});
