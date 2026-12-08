import type { Metric } from "web-vitals";

declare global {
  interface Window {
    /**
     * Defined by the page layout's analytics script when analytics is on:
     * sends a GA4 event through gtag.js or Cloudflare Zaraz, holding it until
     * the analytics script has loaded.
     */
    analyticsEvent?: (name: string, params: GaVitalParams) => void;
    /**
     * Set with analyticsEvent: the share of page views, 0 to 1, that report
     * web vitals (WEB_VITALS_SAMPLE). Unset means all of them.
     */
    webVitalsSample?: number;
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
  /**
   * The share of page views that report vitals, so a report can divide
   * event counts by it; medians and percentiles need no scaling.
   */
  sample_rate: number;
}

export function gaVitalParams(
  metric: Metric,
  sampleRate: number,
): GaVitalParams {
  return {
    value: Math.round(metric.value),
    metric_id: metric.id,
    metric_value: metric.value,
    metric_rating: metric.rating,
    navigation_type: metric.navigationType,
    non_interaction: true,
    sample_rate: sampleRate,
  };
}

/**
 * Whether this page view reports its vitals: `draw` is one Math.random()
 * per page view, in [0, 1), so a rate of 1 always reports and 0 never does.
 */
export function sampledIn(sampleRate: number, draw: number): boolean {
  return draw < sampleRate;
}

/**
 * Reports first contentful paint, largest contentful paint and time to first
 * byte from real visits to GA4, one event each, named FCP, LCP and TTFB. The
 * page view is sampled once, here: it sends all its vitals or none, and the
 * library loads only when analytics is on and this page view is sampled in.
 * The page view itself is never sampled; the analytics script sends it.
 */
export function reportWebVitals(): void {
  const analyticsEvent = window.analyticsEvent;
  const sampleRate = window.webVitalsSample ?? 1;
  if (analyticsEvent === undefined || !sampledIn(sampleRate, Math.random())) {
    return;
  }
  const send = (metric: Metric) => {
    analyticsEvent(metric.name, gaVitalParams(metric, sampleRate));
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
