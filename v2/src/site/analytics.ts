/** Where page views and events go, from the ANALYTICS and GA4_ID settings. */
export type Analytics =
  /** Google's gtag.js, loaded in the page, sending to this GA4 property. */
  | { kind: "gtag"; ga4Id: string }
  /**
   * Cloudflare Zaraz: the page loads its small loader, and Cloudflare's edge
   * sends to GA4 with the property set in the Zaraz dashboard.
   */
  | { kind: "zaraz" }
  | { kind: "off" };

/** The ANALYTICS setting's values. */
export const analyticsKinds = ["gtag", "zaraz", "off"] as const;
export type AnalyticsKind = (typeof analyticsKinds)[number];

/**
 * gtag.js needs a GA4 property, so "gtag" without GA4_ID is off, which keeps
 * a server with neither setting free of analytics as before.
 */
export function analytics(
  kind: AnalyticsKind,
  ga4Id: string | undefined,
): Analytics {
  switch (kind) {
    case "gtag":
      return ga4Id === undefined || ga4Id === ""
        ? { kind: "off" }
        : { kind: "gtag", ga4Id };
    case "zaraz":
      return { kind: "zaraz" };
    case "off":
      return { kind: "off" };
  }
}
