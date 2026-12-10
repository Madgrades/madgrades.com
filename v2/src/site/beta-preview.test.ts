import { describe, expect, it } from "vitest";
import {
  betaFeedbackHref,
  betaHostname,
  classicSiteUrl,
  isBetaPreview,
} from "./beta-preview.ts";

describe("isBetaPreview", () => {
  it("enables on beta.madgrades.com in production", () => {
    expect(
      isBetaPreview(new URL(`https://${betaHostname}/courses/gxsj`), false),
    ).toBe(true);
    expect(isBetaPreview(new URL("https://BETA.MADGRADES.COM/"), false)).toBe(
      true,
    );
  });

  it("stays off on madgrades.com and staging.madgrades.com even with ?beta=1", () => {
    expect(isBetaPreview(new URL("https://madgrades.com/"), false)).toBe(false);
    expect(isBetaPreview(new URL("https://madgrades.com/?beta=1"), false)).toBe(
      false,
    );
    expect(
      isBetaPreview(new URL("https://staging.madgrades.com/"), false),
    ).toBe(false);
    expect(
      isBetaPreview(new URL("https://staging.madgrades.com/?beta=1"), false),
    ).toBe(false);
  });

  it("accepts ?beta=1 on localhost, 127.0.0.1, or dev mode", () => {
    expect(isBetaPreview(new URL("http://localhost:4321/"), false)).toBe(false);
    expect(isBetaPreview(new URL("http://localhost:4321/?beta=1"), false)).toBe(
      true,
    );
    expect(
      isBetaPreview(
        new URL("http://127.0.0.1:4321/courses/gxsj?beta=1"),
        false,
      ),
    ).toBe(true);
    expect(
      isBetaPreview(
        new URL("http://127.0.0.1:4321/courses/gxsj?beta=0"),
        false,
      ),
    ).toBe(false);
    expect(
      isBetaPreview(new URL("http://preview.internal:4321/?beta=1"), true),
    ).toBe(true);
  });
});

describe("classicSiteUrl", () => {
  it("preserves pathname and query params while stripping ?beta", () => {
    expect(
      classicSiteUrl(new URL("https://beta.madgrades.com/courses/gxsj")),
    ).toBe("https://madgrades.com/courses/gxsj");
    expect(
      classicSiteUrl(
        new URL("http://127.0.0.1:4321/search?query=calculus&beta=1"),
      ),
    ).toBe("https://madgrades.com/search?query=calculus");
    expect(classicSiteUrl(new URL("http://127.0.0.1:4321/?beta=1"))).toBe(
      "https://madgrades.com/",
    );
  });

  it("exports the feedback mailto link", () => {
    expect(betaFeedbackHref).toMatch(/^mailto:hello@madgrades\.com/);
  });
});
