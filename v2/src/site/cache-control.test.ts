import { describe, expect, it } from "vitest";
import {
  cacheControlFor,
  localizedPageCacheControl,
  pageCacheControl,
} from "./cache-control.ts";

describe("cacheControlFor", () => {
  it("lets the edge cache pages", () => {
    expect(cacheControlFor(200, "text/html; charset=utf-8")).toBe(
      pageCacheControl,
    );
  });

  it("never caches errors and leaves other types alone", () => {
    expect(cacheControlFor(503, "text/html")).toBe("no-store");
    expect(cacheControlFor(200, "application/grpc-web+proto")).toBeUndefined();
  });

  it("keeps pages in other languages out of the edge cache", () => {
    expect(cacheControlFor(200, "text/html", "zh-CN")).toBe(
      localizedPageCacheControl,
    );
    expect(cacheControlFor(200, "text/html", "en")).toBe(pageCacheControl);
    expect(cacheControlFor(500, "text/html", "zh-CN")).toBe("no-store");
  });
});
