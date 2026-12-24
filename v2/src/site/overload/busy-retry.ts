/**
 * When the busy page (src/pages/busy.astro) loads itself again. The waits
 * grow and are random, so the visitors a spike turned away don't all come
 * back at once, and after the last one only the button is left.
 */

/** The shortest and longest wait before each automatic try, in ms. */
const waitsMs: readonly (readonly [number, number])[] = [
  [5_000, 15_000],
  [15_000, 45_000],
  [45_000, 120_000],
];

/** Tries older than this belong to an earlier spike. */
const forgetAfterMs = 10 * 60_000;

/** The tries this tab has made, kept in its sessionStorage. */
export interface RetryRecord {
  readonly tries: number;
  /** When the last one was scheduled, in Unix milliseconds. */
  readonly at: number;
}

export type RetryPlan =
  | { readonly kind: "wait"; readonly ms: number; readonly record: RetryRecord }
  | { readonly kind: "stop" };

/** What to do after `last`; `random` is from 0 up to 1. */
export function planRetry(
  last: RetryRecord | undefined,
  now: number,
  random: number,
): RetryPlan {
  const tries =
    last === undefined || now - last.at > forgetAfterMs ? 0 : last.tries;
  const wait = waitsMs[tries];
  if (wait === undefined) {
    return { kind: "stop" };
  }
  const [shortest, longest] = wait;
  return {
    kind: "wait",
    ms: Math.round(shortest + random * (longest - shortest)),
    record: { tries: tries + 1, at: now },
  };
}

/** The record `text` holds, or undefined when it isn't one. */
export function parseRetryRecord(text: string | null): RetryRecord | undefined {
  const [tries, at] = (text ?? "").split(" ").map(Number);
  return tries !== undefined &&
    at !== undefined &&
    Number.isInteger(tries) &&
    tries >= 0 &&
    Number.isFinite(at)
    ? { tries, at }
    : undefined;
}

export function formatRetryRecord(record: RetryRecord): string {
  return `${String(record.tries)} ${String(record.at)}`;
}
