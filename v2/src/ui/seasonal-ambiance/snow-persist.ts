import { seedHeroMounds, type SettledFlake, type SnowRim } from "./snow-rim.ts";

/** Session key for the snow carried between pages. */
export const SNOW_SNAPSHOT_KEY = "madgrades-snow";

/** Upper bound on flakes written to session storage. */
export const SNOW_SNAPSHOT_CAP = 150;

export type RimRole = "hero" | "header";

/** A settled flake with its offset as a fraction of its rim's width. */
export interface SavedSettled {
  readonly u: number;
  readonly y: number;
  readonly size: number;
  readonly tone: 0 | 1;
}

/** A falling flake with its position as a fraction of the viewport. */
export interface SavedFalling {
  readonly fx: number;
  readonly fy: number;
  readonly size: number;
  readonly tone: 0 | 1;
}

/**
 * Snow carried between pages. A role is `null` when no rim of that role has
 * been seen, so a page without a hero box does not erase the hero drift.
 */
export interface SnowSnapshot {
  readonly hero: readonly SavedSettled[] | null;
  readonly header: readonly SavedSettled[] | null;
  readonly falling: readonly SavedFalling[];
}

export interface FallingLike {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly tone: 0 | 1;
}

/** Role and width of a rim, remembered even while it is scrolled away. */
export interface RimInfo {
  readonly role: RimRole;
  readonly span: number;
}

function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

/** Keeps every nth item so at most `limit` remain, spread evenly. */
function thin<T>(items: readonly T[], limit: number): T[] {
  if (limit <= 0) {
    return [];
  }
  if (items.length <= limit) {
    return [...items];
  }
  const out: T[] = [];
  const stride = items.length / limit;
  for (let i = 0; i < limit; i++) {
    const item = items[Math.floor(i * stride)];
    if (item !== undefined) {
      out.push(item);
    }
  }
  return out;
}

/**
 * Builds a compact snapshot of the current snow. Settled offsets are stored
 * as a fraction of rim width; falling flakes as a fraction of the viewport.
 * Roles with no rim on this page fall back to `previous`.
 */
export function snapshotSnow(
  rimInfo: ReadonlyMap<number, RimInfo>,
  settled: readonly SettledFlake[],
  falling: readonly FallingLike[],
  viewport: { readonly width: number; readonly height: number },
  previous: SnowSnapshot | null,
  cap: number = SNOW_SNAPSHOT_CAP,
): SnowSnapshot {
  const fallingBudget = Math.min(falling.length, Math.floor(cap / 5));
  const savedFalling: SavedFalling[] =
    viewport.width > 0 && viewport.height > 0
      ? thin(falling, fallingBudget).map((p) => ({
          fx: round(p.x / viewport.width, 3),
          fy: round(p.y / viewport.height, 3),
          size: round(p.size, 1),
          tone: p.tone,
        }))
      : [];

  const roles = new Set<RimRole>();
  for (const info of rimInfo.values()) {
    roles.add(info.role);
  }
  const all: (SavedSettled & { readonly role: RimRole })[] = [];
  for (const flake of settled) {
    const info = rimInfo.get(flake.rimId);
    if (info === undefined || info.span <= 0) {
      continue;
    }
    all.push({
      role: info.role,
      u: round(flake.offsetX / info.span, 4),
      y: round(flake.offsetY, 1),
      size: round(flake.size, 1),
      tone: flake.tone,
    });
  }
  const kept = thin(all, cap - savedFalling.length);
  const pick = (role: RimRole): SavedSettled[] | null => {
    if (!roles.has(role)) {
      return previous?.[role] ? [...previous[role]] : null;
    }
    return kept
      .filter((f) => f.role === role)
      .map(({ u, y, size, tone }) => ({ u, y, size, tone }));
  };
  return { hero: pick("hero"), header: pick("header"), falling: savedFalling };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isTone(value: unknown): value is 0 | 1 {
  return value === 0 || value === 1;
}

function parseSettledList(value: unknown): SavedSettled[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const out: SavedSettled[] = [];
  for (const item of value.slice(0, SNOW_SNAPSHOT_CAP) as unknown[]) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const { u, y, size, tone } = item as Record<string, unknown>;
    if (
      isFiniteNumber(u) &&
      isFiniteNumber(y) &&
      isFiniteNumber(size) &&
      isTone(tone) &&
      u >= 0 &&
      u <= 1 &&
      y >= 0 &&
      y <= 40 &&
      size > 0 &&
      size <= 8
    ) {
      out.push({ u, y, size, tone });
    }
  }
  return out;
}

function parseFallingList(value: unknown): SavedFalling[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const out: SavedFalling[] = [];
  for (const item of value.slice(0, SNOW_SNAPSHOT_CAP) as unknown[]) {
    if (typeof item !== "object" || item === null) {
      continue;
    }
    const { fx, fy, size, tone } = item as Record<string, unknown>;
    if (
      isFiniteNumber(fx) &&
      isFiniteNumber(fy) &&
      isFiniteNumber(size) &&
      isTone(tone) &&
      fx >= -0.1 &&
      fx <= 1.1 &&
      fy >= -0.1 &&
      fy <= 1.1 &&
      size > 0 &&
      size <= 8
    ) {
      out.push({ fx, fy, size, tone });
    }
  }
  return out;
}

/** Parses a stored snapshot, returning `null` for anything malformed. */
export function parseSnapshot(raw: string | null): SnowSnapshot | null {
  if (raw === null || raw === "") {
    return null;
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const record = data as Record<string, unknown>;
  return {
    hero: parseSettledList(record.hero),
    header: parseSettledList(record.header),
    falling: parseFallingList(record.falling),
  };
}

/** Reads the session snapshot; storage errors read as no snapshot. */
export function readSnapshot(): SnowSnapshot | null {
  try {
    return parseSnapshot(sessionStorage.getItem(SNOW_SNAPSHOT_KEY));
  } catch {
    return null;
  }
}

/** Writes the session snapshot; storage errors are ignored. */
export function writeSnapshot(snapshot: SnowSnapshot): void {
  try {
    sessionStorage.setItem(SNOW_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Private windows or a full quota refuse storage; snow just starts fresh.
  }
}

/** Places saved header flakes back on a rim of any width. */
export function restoreHeaderFlakes(
  saved: readonly SavedSettled[],
  rim: SnowRim,
): SettledFlake[] {
  const span = rim.right - rim.left;
  return saved.map((f) => ({
    rimId: rim.id,
    offsetX: Math.min(span, Math.max(0, f.u * span)),
    offsetY: f.y,
    size: f.size,
    tone: f.tone,
  }));
}

const PROFILE_BUCKETS = 48;

/**
 * Rebuilds a hero drift from a thinned snapshot. The saved flakes give a
 * coarse height profile (so scooped hollows stay hollow); a fresh dense seed
 * is then trimmed to that profile so the drift keeps its soft, full texture.
 */
export function restoreHeroFlakes(
  saved: readonly SavedSettled[],
  rim: SnowRim,
  jitter: () => number = Math.random,
): SettledFlake[] {
  const profile = new Array<number>(PROFILE_BUCKETS).fill(-1);
  for (const f of saved) {
    const bucket = Math.min(
      PROFILE_BUCKETS - 1,
      Math.floor(f.u * PROFILE_BUCKETS),
    );
    profile[bucket] = Math.max(profile[bucket] ?? -1, f.y);
  }
  const heightAt = (u: number): number => {
    const bucket = Math.min(
      PROFILE_BUCKETS - 1,
      Math.floor(u * PROFILE_BUCKETS),
    );
    let best = -1;
    for (let b = bucket - 1; b <= bucket + 1; b++) {
      best = Math.max(best, profile[b] ?? -1);
    }
    return best;
  };
  const span = rim.right - rim.left;
  if (span <= 0) {
    return [];
  }
  return seedHeroMounds(rim, jitter).filter(
    (f) => f.offsetY <= heightAt(f.offsetX / span) + 1,
  );
}
