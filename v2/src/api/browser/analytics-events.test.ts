// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { track } from "./analytics-events.ts";

afterEach(() => {
  delete window.analyticsEvent;
});

describe("track", () => {
  it("sends the event once through the layout's analyticsEvent", () => {
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    track({ name: "source_open", params: { source_type: "csv" } });
    expect(analyticsEvent).toHaveBeenCalledOnce();
    expect(analyticsEvent).toHaveBeenCalledWith("source_open", {
      source_type: "csv",
    });
  });

  it("sends empty params for an event without any", () => {
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    track({ name: "share_open" });
    expect(analyticsEvent).toHaveBeenCalledWith("share_open", {});
  });

  it("does nothing when analytics is off", () => {
    expect(() => {
      track({ name: "share_open" });
    }).not.toThrow();
  });
});
