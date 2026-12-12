// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { barHiddenKey, hideBar } from "./bar-hidden.ts";

describe("hideBar", () => {
  it("hides the bar now and stores when", () => {
    const before = Date.now();
    hideBar(window);
    expect(document.documentElement.dataset.barHidden).toBe("");
    const stored = Number(localStorage.getItem(barHiddenKey));
    expect(stored).toBeGreaterThanOrEqual(before);
    expect(stored).toBeLessThanOrEqual(Date.now());
  });
});
