import { describe, expect, it } from "vitest";
import {
  betaFeedbackHref,
  betaHostname,
  classicSiteUrl,
  isBetaPreview,
} from "./beta-preview.ts";

describe("isBetaPreview", () => {
  const beta = `https://${betaHostname}`;
  const staging = "https://staging.madgrades.com";
  const production = "https://madgrades.com";
  // Behind the proxy Astro builds the request URL on localhost.
  const proxied = (path: string): URL => new URL(path, "http://localhost:8080");

  it("enables on the deployment whose site origin is beta.madgrades.com", () => {
    expect(isBetaPreview(beta, proxied("/courses/gxsj"), false)).toBe(true);
    expect(
      isBetaPreview("https://BETA.MADGRADES.COM", proxied("/"), false),
    ).toBe(true);
  });

  it("ignores the request's host", () => {
    expect(
      isBetaPreview(staging, new URL(`https://${betaHostname}/`), false),
    ).toBe(false);
    expect(
      isBetaPreview(production, new URL(`https://${betaHostname}/`), false),
    ).toBe(false);
  });

  it("stays off on madgrades.com and staging.madgrades.com even with ?beta=1", () => {
    for (const origin of [production, staging]) {
      expect(isBetaPreview(origin, proxied("/"), false)).toBe(false);
      expect(isBetaPreview(origin, proxied("/?beta=1"), false)).toBe(false);
    }
  });

  it("accepts ?beta=1 on a localhost or 127.0.0.1 server, or in dev mode", () => {
    const local = "http://localhost:4321";
    expect(isBetaPreview(local, new URL("/", local), false)).toBe(false);
    expect(isBetaPreview(local, new URL("/?beta=1", local), false)).toBe(true);
    const loopback = "http://127.0.0.1:4321";
    expect(
      isBetaPreview(loopback, new URL("/courses/gxsj?beta=1", loopback), false),
    ).toBe(true);
    expect(
      isBetaPreview(loopback, new URL("/courses/gxsj?beta=0", loopback), false),
    ).toBe(false);
    expect(isBetaPreview(staging, proxied("/?beta=1"), true)).toBe(true);
  });

  it("stays off when the site origin is not a URL", () => {
    expect(
      isBetaPreview("beta.madgrades.com", proxied("/?beta=1"), false),
    ).toBe(false);
  });
});

describe("classicSiteUrl", () => {
  const courseUuid = "1f36cc02-0eee-3fcf-be09-1ad17aecf83c";
  const compareUuid = "2c825f2f-8ffd-32eb-b4a5-5ae0b15642db";

  it("maps v2 course pages to their legacy UUID on classic madgrades.com", () => {
    expect(
      classicSiteUrl(
        new URL(
          "https://beta.madgrades.com/courses/gxsj/introduction-to-algorithms",
        ),
        { courseUuid },
      ),
    ).toBe(`https://madgrades.com/courses/${courseUuid}?variant=classic`);
    expect(
      classicSiteUrl(
        new URL(
          "http://127.0.0.1:4321/courses/gxsj?termCode=1252&compareWith=gmup&beta=1",
        ),
        { courseUuid, compareWithUuid: compareUuid },
      ),
    ).toBe(
      `https://madgrades.com/courses/${courseUuid}?termCode=1252&compareWith=${compareUuid}&variant=classic`,
    );
    expect(
      classicSiteUrl(
        new URL("https://beta.madgrades.com/courses/gxsj?compareWith=gmup"),
        { courseUuid },
      ),
    ).toBe(`https://madgrades.com/courses/${courseUuid}?variant=classic`);
  });

  it("falls back to classic home when a course page has no legacy UUID", () => {
    expect(
      classicSiteUrl(new URL("https://beta.madgrades.com/courses/gxsj")),
    ).toBe("https://madgrades.com/?variant=classic");
    expect(
      classicSiteUrl(new URL("https://beta.madgrades.com/courses/gxsj"), {
        courseUuid: "not-a-uuid",
      }),
    ).toBe("https://madgrades.com/?variant=classic");
  });

  it("preserves classic-compatible routes and query params while stripping ?beta", () => {
    expect(
      classicSiteUrl(
        new URL("http://127.0.0.1:4321/search?query=calculus&beta=1"),
      ),
    ).toBe("https://madgrades.com/search?query=calculus&variant=classic");
    expect(
      classicSiteUrl(new URL("https://beta.madgrades.com/explore/courses")),
    ).toBe("https://madgrades.com/explore/courses?variant=classic");
    expect(
      classicSiteUrl(new URL("https://beta.madgrades.com/about?beta=1")),
    ).toBe("https://madgrades.com/about?variant=classic");
    expect(classicSiteUrl(new URL("http://127.0.0.1:4321/?beta=1"))).toBe(
      "https://madgrades.com/?variant=classic",
    );
  });

  it("falls back to classic home for v2-only routes", () => {
    for (const path of [
      "/terms",
      "/terms/spring-2026",
      "/shortlist",
      "/subjects",
      "/subjects/266",
      "/instructors",
      "/instructors/0006043085",
      "/privacy",
      "/ai",
    ]) {
      expect(classicSiteUrl(new URL(`https://beta.madgrades.com${path}`))).toBe(
        "https://madgrades.com/?variant=classic",
      );
    }
  });

  it("exports the feedback mailto link", () => {
    expect(betaFeedbackHref).toMatch(/^mailto:hello@madgrades\.com/);
  });
});
