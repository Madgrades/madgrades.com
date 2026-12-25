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

/**
 * What a tick on a condition that any one of several makes true is stored
 * as: the keys of all of them, such as `placement:math-211|placement:math-221`.
 */
export function eitherKey(keys: readonly string[]): string {
  return [...new Set(keys)].sort().join("|");
}

/**
 * The ticks that say `key` is true: its own, and for "A or B" also one on A
 * or B alone. Never the other way round: "A or B" doesn't say A is true.
 */
export function ticksFor(
  key: string,
  ticks: ReadonlySet<string>,
): readonly string[] {
  if (!key.includes("|")) {
    return ticks.has(key) ? [key] : [];
  }
  const enough = new Set(key.split("|"));
  return [...ticks].filter((tick) =>
    tick.split("|").every((part) => enough.has(part)),
  );
}

/** Whether the ticks say `key` is true ({@link ticksFor}). */
export function isTicked(key: string, ticks: ReadonlySet<string>): boolean {
  return ticksFor(key, ticks).length > 0;
}

/**
 * The ticks with `key` ticked, or, when it already counts as ticked, without
 * any tick that made it so.
 */
export function toggleTick(
  ticks: ReadonlySet<string>,
  key: string,
): ReadonlySet<string> {
  const counted = ticksFor(key, ticks);
  return counted.length === 0
    ? new Set([...ticks, key])
    : new Set([...ticks].filter((tick) => !counted.includes(tick)));
}
