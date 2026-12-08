import { describe, expect, it } from "vitest";
import { languageSwitchHref, returnPath } from "./language-switch.ts";

describe("languageSwitchHref", () => {
  it("names the language and the page to come back to", () => {
    const href = languageSwitchHref(
      "zh-CN",
      new URL("https://madgrades.com/search?query=calc&page=2"),
    );
    const url = new URL(href, "https://madgrades.com");
    expect(url.pathname).toBe("/lang");
    expect(url.searchParams.get("to")).toBe("zh-CN");
    expect(url.searchParams.get("back")).toBe("/search?query=calc&page=2");
  });
});

describe("returnPath", () => {
  it("returns to a page on this site", () => {
    expect(returnPath("/courses/abc?termCode=1252")).toBe(
      "/courses/abc?termCode=1252",
    );
  });

  it("never leaves the site", () => {
    expect(returnPath("https://evil.example/")).toBe("/");
    expect(returnPath("//evil.example/x")).toBe("/");
    expect(returnPath("/\\evil.example")).toBe("/");
    expect(returnPath(null)).toBe("/");
  });
});
