import type { Metric } from "web-vitals";

declare global {
  interface Window {
    /**
     * Defined by the page layout's analytics script when analytics is on:
     * sends a GA4 event through gtag.js or Cloudflare Zaraz, holding it until
     * the analytics script has loaded.
     */
    analyticsEvent?: (name: string, params: GaVitalParams) => void;
  }
}

/** The event parameters one web vital is reported to GA4 with. */
export interface GaVitalParams {
  /** Milliseconds, rounded: GA4 sums and averages integer values. */
  value: number;
  metric_id: string;
  metric_value: number;
  metric_rating: Metric["rating"];
  /** Separates clicks within the site from reloads and back-forward visits. */
  navigation_type: Metric["navigationType"];
  non_interaction: true;
}

export function gaVitalParams(metric: Metric): GaVitalParams {
  return {
    value: Math.round(metric.value),
    metric_id: metric.id,
    metric_value: metric.value,
    metric_rating: metric.rating,
    navigation_type: metric.navigationType,
    non_interaction: true,
  };
}

/**
 * Reports first contentful paint, largest contentful paint and time to first
 * byte from real visits to GA4, one event each, named FCP, LCP and TTFB. The
 * library loads only when analytics is on.
 */
export function reportWebVitals(): void {
  const analyticsEvent = window.analyticsEvent;
  if (analyticsEvent === undefined) {
    return;
  }
  const send = (metric: Metric) => {
    analyticsEvent(metric.name, gaVitalParams(metric));
  };
  import("web-vitals")
    .then(({ onFCP, onLCP, onTTFB }) => {
      onFCP(send);
      onLCP(send);
      onTTFB(send);
    })
    .catch((error: unknown) => {
      // Timing is best effort; a failed chunk load must not break the page.
      console.warn("web vitals unavailable", error);
    });
}
