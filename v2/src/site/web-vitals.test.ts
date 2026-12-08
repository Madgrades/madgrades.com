// @vitest-environment jsdom
import type { Metric } from "web-vitals";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gaVitalParams, reportWebVitals, sampledIn } from "./web-vitals.ts";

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
  delete window.webVitalsSample;
  vi.restoreAllMocks();
});

describe("gaVitalParams", () => {
  it("rounds the value and keeps how the page was reached", () => {
    expect(gaVitalParams(fcp, 0.2)).toEqual({
      value: 42,
      metric_id: "v5-1",
      metric_value: 41.7,
      metric_rating: "good",
      navigation_type: "navigate",
      non_interaction: true,
      sample_rate: 0.2,
    });
  });
});

describe("sampledIn", () => {
  it("takes a page view whose draw is below the rate", () => {
    expect(sampledIn(0.2, 0)).toBe(true);
    expect(sampledIn(0.2, 0.1999)).toBe(true);
    expect(sampledIn(0.2, 0.2)).toBe(false);
    expect(sampledIn(0.2, 0.9)).toBe(false);
  });

  it("takes every page view at 1 and none at 0", () => {
    expect(sampledIn(1, 0)).toBe(true);
    expect(sampledIn(1, 0.999999)).toBe(true);
    expect(sampledIn(0, 0)).toBe(false);
    expect(sampledIn(0, 0.5)).toBe(false);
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

  it("sends every vital of a sampled page view, tagged with the rate", async () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0.1);
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    window.webVitalsSample = 0.2;
    reportWebVitals();
    await vi.waitFor(() => {
      expect(analyticsEvent).toHaveBeenCalledTimes(3);
    });
    expect(random).toHaveBeenCalledTimes(1);
    for (const [, params] of analyticsEvent.mock.calls) {
      expect(params).toEqual(expect.objectContaining({ sample_rate: 0.2 }));
    }
  });

  it("sends none of a page view sampled out", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.2);
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    window.webVitalsSample = 0.2;
    reportWebVitals();
    // Long enough for the mocked library's reports, had it been loaded.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(analyticsEvent).not.toHaveBeenCalled();
  });

  it("sends all vitals with rate 1 when no rate is set", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    reportWebVitals();
    await vi.waitFor(() => {
      expect(analyticsEvent).toHaveBeenCalledTimes(3);
    });
    expect(analyticsEvent).toHaveBeenCalledWith(
      "FCP",
      expect.objectContaining({ sample_rate: 1 }),
    );
  });

  it("does nothing without analytics", () => {
    expect(() => {
      reportWebVitals();
    }).not.toThrow();
  });
});
