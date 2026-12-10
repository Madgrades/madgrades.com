/** Flat top edge of a visible search pill where winter snow can settle. */
export interface SnowRim {
  readonly id: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

/** A snowflake resting along a search box's top rim. */
export interface SettledFlake {
  readonly rimId: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly size: number;
  readonly tone: 0 | 1;
}

/** A settled flake stirred back into the air with an initial drift impulse. */
export interface StirredFlake {
  readonly x: number;
  readonly y: number;
  readonly impulseX: number;
  readonly impulseY: number;
  readonly size: number;
  readonly tone: 0 | 1;
}

export interface RectLike {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface PointerSample {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
}

const LOCAL_BUCKET_PX = 8;
const MAX_LOCAL_FLAKES = 3;
const STIR_RADIUS_PX = 56;

/**
 * Computes the flat top settling rim for a search box rect, insetting past
 * its rounded pill corners. Returns `null` when the box is hidden or off-screen.
 */
export function rimFromRect(
  id: number,
  rect: RectLike,
  viewportWidth: number,
  viewportHeight: number,
): SnowRim | null {
  if (
    rect.width <= 24 ||
    rect.height <= 0 ||
    rect.top + rect.height <= 0 ||
    rect.top >= viewportHeight ||
    rect.left + rect.width <= 0 ||
    rect.left >= viewportWidth
  ) {
    return null;
  }
  const inset = Math.min(rect.height * 0.45, rect.width * 0.12);
  const left = rect.left + inset;
  const right = rect.left + rect.width - inset;
  if (right - left <= 12) {
    return null;
  }
  return { id, left, right, top: rect.top };
}

/** Maximum number of settled flakes allowed on a single rim. */
export function rimCapacity(rim: SnowRim): number {
  const span = rim.right - rim.left;
  return Math.min(44, Math.max(10, Math.floor(span / 10)));
}

/**
 * Attempts to settle a downward-moving snowflake onto the first matching rim
 * it crosses during a frame. Returns the new `SettledFlake` or `null` if the
 * flake should keep falling.
 */
export function trySettleFlake(
  x: number,
  prevY: number,
  nextY: number,
  size: number,
  tone: 0 | 1,
  rims: readonly SnowRim[],
  settled: readonly SettledFlake[],
): SettledFlake | null {
  if (nextY < prevY) {
    return null;
  }
  for (const rim of rims) {
    if (x < rim.left || x > rim.right) {
      continue;
    }
    if (prevY > rim.top + 2 || nextY < rim.top - 1) {
      continue;
    }
    const offsetX = x - rim.left;
    let rimCount = 0;
    let localCount = 0;
    for (const flake of settled) {
      if (flake.rimId !== rim.id) {
        continue;
      }
      rimCount++;
      if (Math.abs(flake.offsetX - offsetX) <= LOCAL_BUCKET_PX) {
        localCount++;
      }
    }
    if (rimCount >= rimCapacity(rim) || localCount >= MAX_LOCAL_FLAKES) {
      return null;
    }
    return {
      rimId: rim.id,
      offsetX,
      offsetY: 0.6 + localCount * 1.35,
      size,
      tone,
    };
  }
  return null;
}

/**
 * Stirs settled flakes near the pointer back into the air, returning the
 * remaining settled flakes and the newly stirred flakes with drift impulses.
 */
export function stirFlakesNearPointer(
  pointer: PointerSample,
  rims: readonly SnowRim[],
  settled: readonly SettledFlake[],
  jitter: () => number = Math.random,
): { remaining: SettledFlake[]; stirred: StirredFlake[] } {
  if (settled.length === 0 || rims.length === 0) {
    return { remaining: [...settled], stirred: [] };
  }
  const rimById = new Map<number, SnowRim>();
  for (const rim of rims) {
    rimById.set(rim.id, rim);
  }

  const remaining: SettledFlake[] = [];
  const stirred: StirredFlake[] = [];
  const clampedPointerVx = Math.max(-240, Math.min(240, pointer.vx));

  for (const flake of settled) {
    const rim = rimById.get(flake.rimId);
    if (rim === undefined) {
      continue;
    }
    const x = rim.left + flake.offsetX;
    const y = rim.top - flake.offsetY;
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    const dist = Math.hypot(dx, dy);

    if (dist > STIR_RADIUS_PX) {
      remaining.push(flake);
      continue;
    }

    const proximity = 1 - dist / STIR_RADIUS_PX;
    const outward = dx === 0 ? (jitter() - 0.5) * 24 : Math.sign(dx) * 18;
    const impulseX =
      clampedPointerVx * 0.28 +
      outward * (0.5 + proximity) +
      (jitter() - 0.5) * 28;
    const impulseY = -(28 + proximity * 46 + jitter() * 18);

    stirred.push({
      x,
      y,
      impulseX,
      impulseY,
      size: flake.size,
      tone: flake.tone,
    });
  }

  return { remaining, stirred };
}
