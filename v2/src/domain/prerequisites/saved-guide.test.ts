import { describe, expect, it } from "vitest";
import { savedGuideHref } from "./saved-guide.ts";

const archived =
  "https://github.com/Madgrades/madgrades-pdf-archive/blob/3390783/catalog/2026-27-spring/courses.pdf";

describe("savedGuideHref", () => {
  it("opens the saved Guide on this site at its page", () => {
    expect(savedGuideHref(archived, 412)).toBe(
      "/sources/catalog/2026-27-spring/courses.pdf#page=412",
    );
  });

  it("opens it at the start without a page", () => {
    expect(savedGuideHref(archived, undefined)).toBe(
      "/sources/catalog/2026-27-spring/courses.pdf",
    );
  });

  it("keeps any other URL", () => {
    expect(savedGuideHref("https://example.com/a.pdf", 3)).toBe(
      "https://example.com/a.pdf",
    );
  });
});
