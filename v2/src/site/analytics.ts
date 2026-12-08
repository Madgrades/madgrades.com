/**
 * Where page views and events go, from the ANALYTICS, GA4_ID and
 * WEB_VITALS_SAMPLE settings.
 */
export type Analytics =
  /** Google's gtag.js, loaded in the page, sending to this GA4 property. */
  | { kind: "gtag"; ga4Id: string; vitalsSample: number }
  /**
   * Cloudflare Zaraz: the page loads its small loader, and Cloudflare's edge
   * sends to GA4 with the property set in the Zaraz dashboard.
   */
  | { kind: "zaraz"; vitalsSample: number }
  | { kind: "off" };

/** The ANALYTICS setting's values. */
export const analyticsKinds = ["gtag", "zaraz", "off"] as const;
export type AnalyticsKind = (typeof analyticsKinds)[number];

/**
 * The share of page views that report web vitals when WEB_VITALS_SAMPLE is
 * not set. Zaraz counts every page view and every event against its free
 * 1,000,000 a month, so it reports vitals from a fifth of page views
 * (docs/DECISIONS.md); gtag.js costs nothing per event.
 */
export const defaultVitalsSample = { gtag: 1, zaraz: 0.2 } as const;

/**
 * gtag.js needs a GA4 property, so "gtag" without GA4_ID is off, which keeps
 * a server with neither setting free of analytics as before.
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
            vitalsSample: vitalsSample ?? defaultVitalsSample.gtag,
          };
    case "zaraz":
      return {
        kind: "zaraz",
        vitalsSample: vitalsSample ?? defaultVitalsSample.zaraz,
      };
    case "off":
      return { kind: "off" };
  }
}
