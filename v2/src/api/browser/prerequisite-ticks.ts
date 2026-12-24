import {
  parseTicks,
  serializeTicks,
  ticksStorageKey,
} from "../../domain/prerequisites/ticks.ts";

const changeEvent = "madgrades:prereq-ticks";

/**
 * The ticks while the browser refuses to store them (blocked site data, a
 * full disk), so the page still works until it's left.
 */
let unstored: ReadonlySet<string> | undefined;

/** The ticks stored in this browser. */
export function readTicks(): ReadonlySet<string> {
  if (unstored !== undefined) {
    return unstored;
  }
  try {
    return parseTicks(localStorage.getItem(ticksStorageKey));
  } catch {
    return new Set();
  }
}

/** Stores the ticks and tells this tab's listeners; other tabs hear `storage`. */
export function writeTicks(ticks: ReadonlySet<string>): void {
  try {
    if (ticks.size === 0) {
      localStorage.removeItem(ticksStorageKey);
    } else {
      localStorage.setItem(ticksStorageKey, serializeTicks(ticks));
    }
    unstored = undefined;
  } catch {
    unstored = ticks;
  }
  window.dispatchEvent(new Event(changeEvent));
}

/**
 * Calls `listener` with the ticks whenever they change in this tab, another
 * tab, or when the page comes back from the back-forward cache. Returns an
 * unsubscribe function.
 */
export function subscribeTicks(
  listener: (ticks: ReadonlySet<string>) => void,
): () => void {
  const notify = () => {
    listener(readTicks());
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === ticksStorageKey) {
      notify();
    }
  };
  window.addEventListener(changeEvent, notify);
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", notify);
  return () => {
    window.removeEventListener(changeEvent, notify);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", notify);
  };
}
