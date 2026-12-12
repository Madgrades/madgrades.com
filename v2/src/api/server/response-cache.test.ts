import { describe, expect, it, vi } from "vitest";
import { ResponseCache } from "./response-cache.ts";

describe("ResponseCache", () => {
  it("loads once per key and version, sharing concurrent calls", async () => {
    const cache = new ResponseCache(10);
    const load = vi.fn(() => Promise.resolve(1));
    const [a, b] = await Promise.all([
      cache.get("v1", "k", load),
      cache.get("v1", "k", load),
    ]);
    expect([a, b]).toEqual([1, 1]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("empties when the data version changes", async () => {
    const cache = new ResponseCache(10);
    await cache.get("v1", "k", () => Promise.resolve(1));
    expect(await cache.get("v2", "k", () => Promise.resolve(2))).toBe(2);
    expect(cache.size).toBe(1);
  });

  it("keeps entries loaded before any version under the first one", async () => {
    const cache = new ResponseCache(10);
    await cache.get(undefined, "k", () => Promise.resolve(1));
    expect(await cache.get("v1", "k", () => Promise.resolve(2))).toBe(1);
    expect(await cache.get("v2", "k", () => Promise.resolve(3))).toBe(3);
  });

  it("retries after a failed load", async () => {
    const cache = new ResponseCache(10);
    await expect(
      cache.get("v1", "k", () => Promise.reject(new Error("down"))),
    ).rejects.toThrow("down");
    expect(await cache.get("v1", "k", () => Promise.resolve(3))).toBe(3);
  });

  it("evicts the least recently used entry", async () => {
    const cache = new ResponseCache(2);
    await cache.get("v", "a", () => Promise.resolve("a"));
    await cache.get("v", "b", () => Promise.resolve("b"));
    await cache.get("v", "a", () => Promise.resolve("a2"));
    await cache.get("v", "c", () => Promise.resolve("c"));
    expect(await cache.get("v", "a", () => Promise.resolve("a3"))).toBe("a");
    expect(await cache.get("v", "b", () => Promise.resolve("b2"))).toBe("b2");
  });
});

describe("ResponseCache generations", () => {
  it("fills a prepared version beside the current one until it is promoted", async () => {
    const cache = new ResponseCache(10);
    await cache.get("v1", "k", () => Promise.resolve("old"));
    cache.prepare("v2");
    expect(await cache.get("v2", "k", () => Promise.resolve("new"))).toBe(
      "new",
    );
    // Visitors still on v1 keep its answers.
    expect(await cache.get("v1", "k", () => Promise.resolve("x"))).toBe("old");
    expect(cache.size).toBe(2);

    cache.promote("v2");
    expect(await cache.get("v2", "k", () => Promise.resolve("y"))).toBe("new");
    expect(cache.size).toBe(1);
  });

  it("starts empty when promoting a version that was never prepared", async () => {
    const cache = new ResponseCache(10);
    await cache.get("v1", "k", () => Promise.resolve(1));
    cache.promote("v1");
    expect(cache.size).toBe(1);
    cache.promote("v2");
    expect(await cache.get("v2", "k", () => Promise.resolve(2))).toBe(2);
  });

  it("loads a version it holds no generation for without keeping it", async () => {
    const cache = new ResponseCache(10);
    await cache.get("v2", "k", () => Promise.resolve("current"));
    cache.prepare("v3");
    await cache.get("v3", "k", () => Promise.resolve("next"));
    // A warm-up render of a release already replaced.
    expect(await cache.get("v1", "k", () => Promise.resolve("stale"))).toBe(
      "stale",
    );
    expect(await cache.get("v2", "k", () => Promise.resolve("x"))).toBe(
      "current",
    );
    expect(await cache.get("v3", "k", () => Promise.resolve("y"))).toBe("next");
  });
});
