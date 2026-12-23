import { describe, expect, it } from "vitest";
import {
  currentGuideCoursesHref,
  GUIDE_ASSETS_URL,
  guideArchiveHref,
  guideAssets,
} from "./guide-archive.ts";

const courses2026 =
  "1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c";

describe("guideArchiveHref", () => {
  it("opens an archived Guide PDF on the site, at its page", () => {
    expect(
      guideArchiveHref(`${GUIDE_ASSETS_URL}${courses2026}.pdf`, 3100),
    ).toBe(`/sources/guide/${courses2026}.pdf#page=3100`);
    expect(
      guideArchiveHref(`${GUIDE_ASSETS_URL}${courses2026}.pdf`, undefined),
    ).toBe(`/sources/guide/${courses2026}.pdf`);
  });

  it("leaves a file in git, or an asset it doesn't list, as it is", () => {
    const workbook =
      "https://github.com/Madgrades/madgrades-pdf-archive/blob/3390783/dapir/top-100/2025-26/2025-26_100_Largest_Courses.xlsx";
    expect(guideArchiveHref(workbook, undefined)).toBe(workbook);
    const unknown = `${GUIDE_ASSETS_URL}${"0".repeat(64)}.pdf`;
    expect(guideArchiveHref(unknown, 3)).toBe(unknown);
  });

  it("lists each asset once, by sha256, as a PDF of a catalog edition", () => {
    expect(guideAssets.get(courses2026)).toBe("2026-27-spring-courses.pdf");
    for (const [sha, name] of guideAssets) {
      expect(sha).toMatch(/^[0-9a-f]{64}$/);
      expect(name).toMatch(/^\d{4}-\d{2}-[a-z0-9-]+\.pdf$/);
    }
  });
});

describe("currentGuideCoursesHref", () => {
  it("opens the named edition's archived course catalog on the site", () => {
    expect(currentGuideCoursesHref).toBe(`/sources/guide/${courses2026}.pdf`);
  });
});
