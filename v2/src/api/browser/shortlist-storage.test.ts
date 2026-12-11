// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shortlistStorageKey } from "../../domain/shortlist/shortlist.ts";
import {
  addStoredShortlist,
  clearStoredShortlist,
  readShortlist,
  removeStoredShortlist,
  subscribeShortlist,
  toggleStoredShortlist,
  writeShortlist,
} from "./shortlist-storage.ts";

describe("shortlist browser storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("reads, writes, toggles, removes and clears", () => {
    expect(readShortlist()).toEqual([]);
    expect(toggleStoredShortlist("gxsj")).toEqual(["gxsj"]);
    expect(readShortlist()).toEqual(["gxsj"]);

    expect(toggleStoredShortlist("gmup")).toEqual(["gxsj", "gmup"]);
    expect(removeStoredShortlist("gxsj")).toEqual(["gmup"]);
    expect(clearStoredShortlist()).toEqual([]);
    expect(localStorage.getItem(shortlistStorageKey)).toBeNull();
  });

  it("notifies subscribers on local writes and storage events", () => {
    const listener = vi.fn();
    const stop = subscribeShortlist(listener);

    writeShortlist(["gxsj", "gmup"]);
    expect(listener).toHaveBeenCalledWith(["gxsj", "gmup"]);

    listener.mockClear();
    window.dispatchEvent(
      new StorageEvent("storage", { key: shortlistStorageKey }),
    );
    expect(listener).toHaveBeenCalledWith(["gxsj", "gmup"]);

    stop();
    listener.mockClear();
    clearStoredShortlist();
    expect(listener).not.toHaveBeenCalled();
  });

  it("sends shortlist_add and shortlist_remove once per real change", () => {
    const analyticsEvent = vi.fn();
    window.analyticsEvent = analyticsEvent;
    try {
      toggleStoredShortlist("gxsj");
      addStoredShortlist("gxsj");
      toggleStoredShortlist("gxsj");
      removeStoredShortlist("gxsj");
      expect(analyticsEvent.mock.calls).toEqual([
        ["shortlist_add", {}],
        ["shortlist_remove", {}],
      ]);
    } finally {
      delete window.analyticsEvent;
    }
  });
});
