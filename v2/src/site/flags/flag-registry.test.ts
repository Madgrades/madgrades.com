import { describe, expect, it } from "vitest";
import {
  flagNamePattern,
  flagRegistry,
  launchedFlagMaxDays,
  type FlagDefinition,
} from "./flag-registry.ts";

const flags: readonly FlagDefinition[] = flagRegistry;
const dayMs = 24 * 60 * 60 * 1000;
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

describe("the flag registry", () => {
  it("names each flag once, in lowercase words joined by hyphens", () => {
    const names = flags.map((flag) => flag.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      expect(name).toMatch(flagNamePattern);
    }
  });

  it("says what each flag does, who owns it and how it goes away", () => {
    for (const flag of flags) {
      expect(flag.description.length, flag.name).toBeGreaterThan(10);
      expect(flag.owner, flag.name).not.toBe("");
      expect(flag.removal.length, flag.name).toBeGreaterThan(10);
      expect(flag.added, flag.name).toMatch(isoDate);
    }
  });

  // The note is printed to whoever removes a launched flag, so it must not
  // tell them to delete the feature students now have.
  it("says first what a lab's removal keeps after launch", () => {
    for (const flag of flags) {
      if (flag.stage.kind !== "internal") {
        expect(flag.removal, flag.name).toMatch(/^After launch, /);
      }
    }
  });

  // The point of this test is that it starts failing by itself: a flag
  // launched for everyone has a dead off branch, so remove it (with its
  // registry entry) rather than raising the limit.
  it(`holds no flag launched more than ${String(launchedFlagMaxDays)} days ago`, () => {
    const now = Date.now();
    const stale = flags.flatMap((flag) => {
      if (flag.stage.kind !== "launched") {
        return [];
      }
      expect(flag.stage.launched, flag.name).toMatch(isoDate);
      const days = (now - Date.parse(flag.stage.launched)) / dayMs;
      return days > launchedFlagMaxDays
        ? [`${flag.name} (launched ${flag.stage.launched}): ${flag.removal}`]
        : [];
    });
    expect(stale, "Remove these flags and their off branches").toEqual([]);
  });
});
