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
  navigationType: "prerender",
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
  delete window.gtag;
});

describe("gaVitalParams", () => {
  it("rounds the value and keeps how the page was reached", () => {
    expect(gaVitalParams(fcp)).toEqual({
      value: 42,
      metric_id: "v5-1",
      metric_value: 41.7,
      metric_rating: "good",
      navigation_type: "prerender",
      non_interaction: true,
    });
  });
});

describe("reportWebVitals", () => {
  it("sends FCP, LCP and TTFB as GA4 events", async () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    reportWebVitals();
    await vi.waitFor(() => {
      expect(gtag).toHaveBeenCalledTimes(3);
    });
    expect(gtag.mock.calls.map((call) => call[1] as string)).toEqual([
      "FCP",
      "LCP",
      "TTFB",
    ]);
    expect(gtag).toHaveBeenCalledWith(
      "event",
      "LCP",
      expect.objectContaining({ value: 90 }),
    );
  });

  it("does nothing without GA4", () => {
    expect(() => {
      reportWebVitals();
    }).not.toThrow();
  });
});
