import { describe, expect, it } from "vitest";
import { cacheControlFor, pageCacheControl } from "./cache-control.ts";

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
});
