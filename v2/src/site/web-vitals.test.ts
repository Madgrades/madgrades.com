// @vitest-environment jsdom
import type { Metric } from "web-vitals";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gaVitalParams, reportWebVitals } from "./web-vitals.ts";

const fcp: Metric = {
  name: "FCP",
  value: 41.7,
  rating: "good",
  delta: 41.7,
  id: "v5-1",
  navigationId: 1,
  entries: [],
  navigationType: "navigate",
};

vi.mock("web-vitals", () => ({
  onFCP: (report: (m: Metric) => void) => {
    report(fcp);
  },
  onLCP: (report: (m: Metric) => void) => {
    report({ ...fcp, name: "LCP", id: "v5-2", value: 90.2 });
  },
  onTTFB: (report: (m: Metric) => void) => {
    report({ ...fcp, name: "TTFB", id: "v5-3", value: 0 });
  },
}));

afterEach(() => {
  delete window.analyticsEvent;
});

describe("gaVitalParams", () => {
  it("rounds the value and keeps how the page was reached", () => {
    expect(gaVitalParams(fcp)).toEqual({
      value: 42,
      metric_id: "v5-1",
      metric_value: 41.7,
      metric_rating: "good",
      navigation_type: "navigate",
      non_interaction: true,
    });
  });
});

describe("reportWebVitals", () => {
  it("sends FCP, LCP and TTFB as GA4 events", async () => {
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    reportWebVitals();
    await vi.waitFor(() => {
      expect(analyticsEvent).toHaveBeenCalledTimes(3);
    });
    expect(analyticsEvent.mock.calls.map((call) => call[0] as string)).toEqual([
      "FCP",
      "LCP",
      "TTFB",
    ]);
    expect(analyticsEvent).toHaveBeenCalledWith(
      "LCP",
      expect.objectContaining({ value: 90 }),
    );
  });

  it("does nothing without analytics", () => {
    expect(() => {
      reportWebVitals();
    }).not.toThrow();
  });
});
