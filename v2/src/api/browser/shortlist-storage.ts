import {
  addToShortlist,
  normalizeShortlistCodes,
  parseShortlist,
  removeFromShortlist,
  serializeShortlist,
  shortlistStorageKey,
  toggleShortlist,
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

/** Adds one course to localStorage if not present and under the limit. */
export function addStoredShortlist(code: string): readonly string[] {
  return writeShortlist(addToShortlist(readShortlist(), code));
}

/** Toggles one course in localStorage and returns the updated shortlist. */
export function toggleStoredShortlist(code: string): readonly string[] {
  return writeShortlist(toggleShortlist(readShortlist(), code));
}

/** Removes one course from localStorage and returns the updated shortlist. */
export function removeStoredShortlist(code: string): readonly string[] {
  return writeShortlist(removeFromShortlist(readShortlist(), code));
}

/** Clears all saved courses from localStorage. */
export function clearStoredShortlist(): readonly string[] {
  return writeShortlist([]);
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
