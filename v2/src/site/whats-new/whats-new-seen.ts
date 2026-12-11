/**
 * What this browser has seen of What's new, kept in localStorage (no
 * cookies): the id of the newest entry it has opened, and whether the beta
 * welcome has been shown. Storage can be blocked; then nothing is
 * remembered and nothing breaks.
 */

export const seenEntryKey = "madgrades.whatsNew.seen.v1";
export const betaWelcomeKey = "madgrades.betaWelcome.v1";

/** Whether the newest entry is one this browser has not opened yet. */
export function hasUnseen(latestId: string, seenId: string | null): boolean {
  return latestId !== "" && seenId !== latestId;
}

/** Whether to open the beta welcome on this page load. */
export function shouldWelcome(
  isBeta: boolean,
  welcomed: string | null,
): boolean {
  return isBeta && welcomed === null;
}

/** Reads a key, or null when it is unset or storage is blocked. */
export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    // Blocked storage (private modes, strict settings) reads as unset.
    return null;
  }
}

/** Writes a key; blocked storage only means it is not remembered. */
export function writeStored(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Blocked storage: the dot or welcome may show again next visit.
  }
}
