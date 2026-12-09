// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shortlistStorageKey } from "../../domain/shortlist/shortlist.ts";
import {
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
});
