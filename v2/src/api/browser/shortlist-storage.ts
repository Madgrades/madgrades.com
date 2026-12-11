import { track } from "./analytics-events.ts";
import {
  addToShortlist,
  normalizeShortlistCodes,
  parseShortlist,
  parseShortlistView,
  removeFromShortlist,
  serializeShortlist,
  shortlistStorageKey,
  shortlistViewStorageKey,
  toggleShortlist,
  type ShortlistView,
} from "../../domain/shortlist/shortlist.ts";

const changeEvent = "madgrades:shortlist";

/** Reads the visitor's saved course codes from localStorage. */
export function readShortlist(): readonly string[] {
  try {
    return parseShortlist(localStorage.getItem(shortlistStorageKey));
  } catch {
    return [];
  }
}

/** Writes the visitor's saved course codes to localStorage and notifies listeners. */
export function writeShortlist(codes: readonly string[]): readonly string[] {
  const normalized = normalizeShortlistCodes(codes);
  try {
    if (normalized.length === 0) {
      localStorage.removeItem(shortlistStorageKey);
    } else {
      localStorage.setItem(shortlistStorageKey, serializeShortlist(normalized));
    }
  } catch {
    // Private windows may refuse storage; listeners still receive the update.
  }
  window.dispatchEvent(
    new CustomEvent<readonly string[]>(changeEvent, { detail: normalized }),
  );
  return normalized;
}

/**
 * Writes one course's change and reports it to analytics, but only when the
 * course went in or out (a full shortlist refuses an add).
 */
function changeOne(
  code: string,
  change: (codes: readonly string[]) => readonly string[],
): readonly string[] {
  const before = readShortlist();
  const next = writeShortlist(change(before));
  const had = before.includes(code.trim());
  const has = next.includes(code.trim());
  if (had !== has) {
    track({ name: has ? "shortlist_add" : "shortlist_remove" });
  }
  return next;
}

/** Adds one course to localStorage if not present and under the limit. */
export function addStoredShortlist(code: string): readonly string[] {
  return changeOne(code, (codes) => addToShortlist(codes, code));
}

/** Toggles one course in localStorage and returns the updated shortlist. */
export function toggleStoredShortlist(code: string): readonly string[] {
  return changeOne(code, (codes) => toggleShortlist(codes, code));
}

/** Removes one course from localStorage and returns the updated shortlist. */
export function removeStoredShortlist(code: string): readonly string[] {
  return changeOne(code, (codes) => removeFromShortlist(codes, code));
}

/** Clears all saved courses from localStorage. */
export function clearStoredShortlist(): readonly string[] {
  return writeShortlist([]);
}

/** Reads the visitor's preferred shortlist comparison layout from localStorage. */
export function readShortlistView(): ShortlistView {
  try {
    return parseShortlistView(localStorage.getItem(shortlistViewStorageKey));
  } catch {
    return "columns";
  }
}

/** Persists the visitor's preferred shortlist comparison layout in localStorage. */
export function writeShortlistView(view: ShortlistView): ShortlistView {
  try {
    if (view === "columns") {
      localStorage.removeItem(shortlistViewStorageKey);
    } else {
      localStorage.setItem(shortlistViewStorageKey, view);
    }
  } catch {
    // Private windows may refuse storage; the in-memory selection still updates.
  }
  return view;
}

/**
 * Subscribes to shortlist changes in this tab, other tabs, bfcache restores,
 * and prerender activations. Returns an unsubscribe function.
 */
export function subscribeShortlist(
  listener: (codes: readonly string[]) => void,
): () => void {
  const notify = () => {
    listener(readShortlist());
  };
  const onCustom = (event: Event) => {
    if (event instanceof CustomEvent && Array.isArray(event.detail)) {
      listener(event.detail as readonly string[]);
      return;
    }
    notify();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === shortlistStorageKey) {
      notify();
    }
  };
  window.addEventListener(changeEvent, onCustom);
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", notify);
  if (document.prerendering) {
    document.addEventListener("prerenderingchange", notify, { once: true });
  }
  return () => {
    window.removeEventListener(changeEvent, onCustom);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", notify);
  };
}
