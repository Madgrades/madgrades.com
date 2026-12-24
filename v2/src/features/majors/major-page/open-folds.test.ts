// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { rememberOpenFolds } from "./open-folds.ts";

const load = (type: string) => {
  document.body.innerHTML = ["group-1", "group-2"]
    .map((id) => `<div id="${id}" data-major-group><details></details></div>`)
    .join("");
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([
    { type } as unknown as PerformanceNavigationTiming,
  ]);
  rememberOpenFolds(window);
  return [...document.querySelectorAll("details")];
};

describe("rememberOpenFolds", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it.each([
    ["back_forward", [false, true]],
    ["reload", [false, true]],
    ["navigate", [false, false]],
  ])("after %s", (type, open) => {
    const second = load("navigate")[1];
    if (second !== undefined) {
      second.open = true;
      second.dispatchEvent(new Event("toggle"));
    }
    expect(load(type).map((fold) => fold.open)).toEqual(open);
  });
});
