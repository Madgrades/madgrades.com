import { describe, expect, it } from "vitest";
import {
  markdownPath,
  markdownResponse,
  prefersMarkdown,
  type MarkdownPage,
} from "./markdown-response.ts";

describe("prefersMarkdown", () => {
  it.each([
    ["text/markdown", true],
    ["text/markdown, text/html;q=0.9, */*;q=0.8", true],
    ["text/markdown, text/html", true],
    ["text/html, text/markdown;q=0.5", false],
    ["text/markdown;q=0", false],
    // Browsers and plain curl or wget.
    [
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      false,
    ],
    ["*/*", false],
  ])("%s: %s", (accept, expected) => {
    expect(prefersMarkdown(accept)).toBe(expected);
  });

  it("is false without an Accept header", () => {
    expect(prefersMarkdown(null)).toBe(false);
  });
});

const ready: MarkdownPage = {
  kind: "ready",
  path: "/courses/abc",
  markdown: "# COMP SCI 577\n",
  noindex: false,
};

describe("markdownResponse", () => {
  it("serves its own .md URL as markdown that caches like a page", async () => {
    const response = markdownResponse(ready, "md-url");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/markdown; charset=utf-8",
    );
    expect(response.headers.get("cache-control")).toMatch(/^public, /);
    expect(response.headers.get("link")).toBe(
      '<https://madgrades.com/courses/abc>; rel="canonical"',
    );
    expect(await response.text()).toBe("# COMP SCI 577\n");
  });

  it.each(["md-url", "negotiated"] as const)(
    "tells search engines to leave out a noindex page's copy (%s), and only that",
    (route) => {
      const robots = (page: MarkdownPage) =>
        markdownResponse(page, route).headers.get("x-robots-tag");
      expect(robots({ ...ready, noindex: true })).toBe("noindex");
      expect(robots(ready)).toBeNull();
    },
  );

  it("keeps markdown at the HTML URL out of shared caches", () => {
    const response = markdownResponse(ready, "negotiated");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("vary")).toBe("Accept");
  });

  it("sends a moved course to its new .md URL, or its page when negotiated", () => {
    const moved: MarkdownPage = { kind: "moved", path: "/courses/new" };
    expect(markdownResponse(moved, "md-url").headers.get("location")).toBe(
      "/courses/new.md",
    );
    const negotiated = markdownResponse(moved, "negotiated");
    expect(negotiated.status).toBe(301);
    expect(negotiated.headers.get("location")).toBe("/courses/new");
    expect(negotiated.headers.get("cache-control")).toBe("private, no-store");
  });

  it("answers 404, never cached, for a page that doesn't exist", () => {
    const response = markdownResponse({ kind: "not-found" }, "md-url");
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});

describe("markdownPath", () => {
  it("adds .md to a page's path", () => {
    expect(markdownPath("/subjects/266")).toBe("/subjects/266.md");
  });
});
