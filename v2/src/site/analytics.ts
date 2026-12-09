/**
 * Where page views and events go, from the ANALYTICS, GA4_ID and
 * WEB_VITALS_SAMPLE settings.
 */
export type Analytics =
  /**
   * Google's gtag.js, loaded off the critical path (the page layout says
   * when), sending to this GA4 property.
   */
  { kind: "gtag"; ga4Id: string; vitalsSample: number } | { kind: "off" };

/** The ANALYTICS setting's values. */
export const analyticsKinds = ["gtag", "off"] as const;
export type AnalyticsKind = (typeof analyticsKinds)[number];

/**
 * The share of page views that report web vitals when WEB_VITALS_SAMPLE is
 * not set: a fifth gives stable medians at the site's traffic with a fifth
 * of the events (docs/DECISIONS.md).
 */
export const defaultVitalsSample = 0.2;

/**
 * gtag.js needs a GA4 property, so "gtag" without GA4_ID is off, which keeps
 * a server with neither setting free of analytics.
 * `vitalsSample` is WEB_VITALS_SAMPLE, between 0 and 1 (astro.config.ts
 * checks the range).
 */
export function analytics(
  kind: AnalyticsKind,
  ga4Id: string | undefined,
  vitalsSample?: number,
): Analytics {
  switch (kind) {
    case "gtag":
      return ga4Id === undefined || ga4Id === ""
        ? { kind: "off" }
        : {
            kind: "gtag",
            ga4Id,
            vitalsSample: vitalsSample ?? defaultVitalsSample,
          };
    case "off":
      return { kind: "off" };
  }
}
