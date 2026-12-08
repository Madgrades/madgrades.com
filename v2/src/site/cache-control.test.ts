import { describe, expect, it } from "vitest";
import { cacheControlFor, pageCacheControl } from "./cache-control.ts";

describe("cacheControlFor", () => {
  it("keeps pages out of shared caches", () => {
    expect(pageCacheControl).toBe("private, max-age=300");
    expect(cacheControlFor(200, "text/html; charset=utf-8")).toBe(
      pageCacheControl,
    );
    expect(cacheControlFor(404, "text/html")).toBe(pageCacheControl);
  });

  it("never lets a shared cache store HTML", () => {
    for (const status of [200, 301, 404, 500, 503]) {
      const value = cacheControlFor(status, "text/html") ?? "";
      expect(value).not.toMatch(/public|s-maxage|stale-while-revalidate/);
    }
  });

  it("never caches errors and leaves other types alone", () => {
    expect(cacheControlFor(503, "text/html")).toBe("no-store");
    expect(cacheControlFor(200, "application/grpc-web+proto")).toBeUndefined();
  });
});
