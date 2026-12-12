/**
 * The localStorage key for the courses and conditions a student ticked on
 * prerequisites pages. One key for every page, so a tick counts wherever
 * the same course or condition appears. Never sent anywhere.
 */
export const ticksStorageKey = "madgrades.prereq-ticks.v1";

/** The most ticks kept; a student ticks a few dozen at most. */
const maxTicks = 500;

/** Parses stored ticks, ignoring anything that isn't a list of strings. */
export function parseTicks(raw: string | null): ReadonlySet<string> {
  if (raw === null) {
    return new Set();
  }
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? new Set(
          value
            .filter((item): item is string => typeof item === "string")
            .slice(0, maxTicks),
        )
      : new Set();
  } catch {
    return new Set();
  }
}

/** Serializes ticks for storage, sorted so equal sets store alike. */
export function serializeTicks(ticks: ReadonlySet<string>): string {
  return JSON.stringify([...ticks].sort().slice(0, maxTicks));
}

/** The ticks with `key` ticked or unticked. */
export function toggleTick(
  ticks: ReadonlySet<string>,
  key: string,
): ReadonlySet<string> {
  const next = new Set(ticks);
  if (!next.delete(key)) {
    next.add(key);
  }
  return next;
}
