import { afterEach, describe, expect, it, vi } from "vitest";
import {
  hasUnseen,
  readStored,
  seenEntryKey,
  shouldWelcome,
  writeStored,
} from "./whats-new-seen.ts";

describe("hasUnseen", () => {
  it("is true until the newest entry has been opened", () => {
    expect(hasUnseen("gpa-math", null)).toBe(true);
    expect(hasUnseen("gpa-math", "new-madgrades")).toBe(true);
    expect(hasUnseen("gpa-math", "gpa-math")).toBe(false);
  });

  it("is false with no entries", () => {
    expect(hasUnseen("", null)).toBe(false);
  });
});

describe("shouldWelcome", () => {
  it("welcomes only on the beta site, only once", () => {
    expect(shouldWelcome(true, null)).toBe(true);
    expect(shouldWelcome(true, "shown")).toBe(false);
    expect(shouldWelcome(false, null)).toBe(false);
  });
});

describe("stored values", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("round-trips through localStorage", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
    expect(readStored(seenEntryKey)).toBeNull();
    writeStored(seenEntryKey, "gpa-math");
    expect(readStored(seenEntryKey)).toBe("gpa-math");
  });

  it("reads blocked storage as unset and never throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(readStored(seenEntryKey)).toBeNull();
    expect(() => {
      writeStored(seenEntryKey, "gpa-math");
    }).not.toThrow();
  });
});
