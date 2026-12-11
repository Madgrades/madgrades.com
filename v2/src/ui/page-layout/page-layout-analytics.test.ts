import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it, vi } from "vitest";
import { ApiTiming } from "../../api/server/api-timing.ts";
import type { AnalyticsKind } from "../../site/analytics.ts";
import { termName } from "../../i18n/term-name.ts";
import PageLayout from "./page-layout.astro";

const env = vi.hoisted(
  (): {
    analytics: AnalyticsKind;
    ga4Id: string | undefined;
    vitalsSample: number | undefined;
  } => ({
    analytics: "gtag",
    ga4Id: undefined,
    vitalsSample: undefined,
  }),
);

vi.mock("astro:env/server", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  get ANALYTICS() {
    return env.analytics;
  },
  get GA4_ID() {
    return env.ga4Id;
  },
  get WEB_VITALS_SAMPLE() {
    return env.vitalsSample;
  },
}));

async function render(
  analytics: AnalyticsKind,
  ga4Id: string | undefined,
  vitalsSample?: number,
): Promise<string> {
  env.analytics = analytics;
  env.ga4Id = ga4Id;
  env.vitalsSample = vitalsSample;
  const container = await AstroContainer.create();
  return container.renderToString(PageLayout, {
    partial: false,
    request: new Request("http://localhost:4321/"),
    locals: { look: "parity", apiTiming: new ApiTiming() },
    props: {
      title: "Home",
      description: "",
      active: undefined,
      headerSearch: false,
      chrome: {
        search: { subjects: {}, labels: {} as never },
        updatedTerm: termName({ season: "fall", year: 2025 }),
        uptime: { kind: "up", percent: 99.9 },
        now: new Date("2026-06-15T12:00:00Z"),
      },
    },
  });
}

describe("PageLayout's analytics", () => {
  it("loads gtag.js for the GA4 property, vitals from a fifth of views", async () => {
    const html = await render("gtag", "G-TEST");
    expect(html).toContain('data-ga="G-TEST"');
    expect(html).toContain("googletagmanager.com/gtag/js");
    expect(html).toContain('data-vitals-sample="0.2"');
  });

  it("waits for a prerendered page to be shown and counts back-forward restores", async () => {
    const html = await render("gtag", "G-TEST");
    expect(html).toContain("prerenderingchange");
    expect(html).toContain("event.persisted");
  });

  it("hands GA the landing URL before campaign tags leave the address bar", async () => {
    const html = await render("gtag", "G-TEST");
    expect(html).toContain(
      'gtag("config", ga, { page_location: location.href })',
    );
  });

  it("passes WEB_VITALS_SAMPLE to the page", async () => {
    const html = await render("gtag", "G-TEST", 0.5);
    expect(html).toContain('data-vitals-sample="0.5"');
  });

  it("loads nothing when off or without a GA4 property for gtag", async () => {
    for (const html of [
      await render("off", "G-TEST"),
      await render("gtag", undefined),
    ]) {
      expect(html).not.toContain("googletagmanager");
      expect(html).not.toContain("G-TEST");
      expect(html).not.toContain("data-vitals-sample");
    }
  });
});
