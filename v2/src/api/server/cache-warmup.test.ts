import { describe, expect, it, vi } from "vitest";
import {
  PageTraffic,
  isWarmable,
  warmPages,
  warmupPaths,
} from "./cache-warmup.ts";

describe("isWarmable", () => {
  it("takes the pages whose renders fill the API cache", () => {
    for (const path of [
      "/",
      "/explore",
      "/explore/courses",
      "/courses/gxsj/x",
      "/subjects/266",
      "/instructors/abc",
      "/majors",
      "/majors/computer-sciences-bs",
    ]) {
      expect(isWarmable(path)).toBe(true);
    }
    for (const path of ["/about", "/search", "/_astro/a.js", "/healthz"]) {
      expect(isWarmable(path)).toBe(false);
    }
  });
});

describe("PageTraffic", () => {
  it("ranks warmable pages by views", () => {
    const traffic = new PageTraffic();
    traffic.record("/courses/a");
    traffic.record("/courses/b");
    traffic.record("/courses/b");
    traffic.record("/about");
    traffic.record("/about");
    traffic.record("/about");
    expect(traffic.top(10)).toEqual(["/courses/b", "/courses/a"]);
  });

  it("keeps the busiest pages when it fills up", () => {
    const traffic = new PageTraffic();
    traffic.record("/courses/busy");
    traffic.record("/courses/busy");
    for (let i = 0; i < 2_001; i++) {
      traffic.record(`/courses/${String(i)}`);
    }
    expect(traffic.top(1)).toEqual(["/courses/busy"]);
    expect(traffic.top(5_000).length).toBeLessThanOrEqual(2_000);
  });
});

describe("warmupPaths", () => {
  it("puts home, explore and traffic first, then ranked pages in turn, once each, up to the limit", () => {
    const ranked = {
      courses: ["/courses/c1", "/courses/c2"],
      subjects: ["/subjects/s1"],
      instructors: ["/instructors/i1", "/instructors/i2"],
    };
    expect(warmupPaths(["/courses/c2", "/"], ranked, 100)).toEqual([
      "/",
      "/explore",
      "/courses/c2",
      "/courses/c1",
      "/subjects/s1",
      "/instructors/i1",
      "/instructors/i2",
    ]);
    expect(warmupPaths([], ranked, 3)).toEqual([
      "/",
      "/explore",
      "/courses/c1",
    ]);
  });
});

describe("warmPages", () => {
  it("renders every page, two at a time, and counts failures", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    let open = 0;
    let mostOpen = 0;
    const result = await warmPages(
      ["/a", "/b", "/bad", "/c", "/d"],
      async (path) => {
        open++;
        mostOpen = Math.max(mostOpen, open);
        await new Promise((resolve) => setTimeout(resolve, 5));
        open--;
        if (path === "/bad") {
          throw new Error("HTTP 500");
        }
      },
      new AbortController().signal,
    );
    expect(result).toEqual({ rendered: 4, failed: 1 });
    expect(mostOpen).toBe(2);
  });

  it("starts no page once aborted, and passes the signal on", async () => {
    const abort = new AbortController();
    const started: string[] = [];
    const result = await warmPages(
      ["/a", "/b", "/c", "/d"],
      (path, signal) => {
        started.push(path);
        if (path === "/b") {
          abort.abort();
        }
        return signal.aborted
          ? Promise.reject(new Error("aborted"))
          : Promise.resolve();
      },
      abort.signal,
    );
    expect(started).toEqual(["/a", "/b"]);
    expect(result).toEqual({ rendered: 1, failed: 0 });
  });
});
