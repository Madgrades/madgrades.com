/** Flat top edge of a visible search pill where winter snow can settle. */
export interface SnowRim {
  readonly id: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly isHero: boolean;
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
  readonly vy?: number;
}

const LOCAL_BUCKET_PX = 8;
const MAX_LOCAL_FLAKES = 3;
export const STIR_RADIUS_PX = 26;
export const MAX_STIR_PER_EVENT = 10;

const HERO_MOUND_PEAKS: readonly {
  readonly center: number;
  readonly sigma: number;
  readonly amplitude: number;
}[] = [
  { center: 0.19, sigma: 0.068, amplitude: 9.5 },
  { center: 0.5, sigma: 0.085, amplitude: 14.2 },
  { center: 0.8, sigma: 0.065, amplitude: 10.4 },
];

/**
 * Computes the flat top settling rim for a search box rect, insetting past
 * its rounded pill corners. Returns `null` when the box is hidden or off-screen.
 */
export function rimFromRect(
  id: number,
  rect: RectLike,
  viewportWidth: number,
  viewportHeight: number,
  isHero = false,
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
  return { id, left, right, top: rect.top, isHero };
}

/**
 * Target snowdrift height (in CSS pixels) at normalized position `u` in [0, 1]
 * along the Home hero search bar. Forms 3 gentle asymmetric mounds peaking
 * around 10 to 15px high and tapering smoothly to 0px at both rounded ends.
 */
export function heroMoundHeight(u: number): number {
  if (u <= 0 || u >= 1) {
    return 0;
  }
  const edge = Math.min(u, 1 - u);
  const rampT = Math.min(1, edge / 0.14);
  const smoothRamp = rampT * rampT * (3 - 2 * rampT);

  let height = 0.6;
  for (const peak of HERO_MOUND_PEAKS) {
    const d = (u - peak.center) / peak.sigma;
    height += peak.amplitude * Math.exp(-0.5 * d * d);
  }
  return height * smoothRamp;
}

/**
 * Pre-seeds particulate, wispy snow mounds along a Home hero search rim.
 * Returns an empty array for non-hero rims so header search bars stay subtle.
 */
export function seedHeroMounds(
  rim: SnowRim,
  jitter: () => number = Math.random,
): SettledFlake[] {
  if (!rim.isHero) {
    return [];
  }
  const span = rim.right - rim.left;
  if (span <= 24) {
    return [];
  }

  const flakes: SettledFlake[] = [];
  const step = 3.8;
  const columns = Math.max(16, Math.floor(span / step));

  for (let i = 0; i <= columns; i++) {
    const u = i / columns;
    const targetHeight = heroMoundHeight(u);
    if (targetHeight < 0.7) {
      continue;
    }

    const baseX = u * span;
    const layers = Math.max(1, Math.round(targetHeight / 2.4));

    for (let layer = 0; layer < layers; layer++) {
      const layerFraction = layers === 1 ? 0.4 : layer / (layers - 1);
      const offsetX = Math.max(
        0,
        Math.min(span, baseX + (jitter() - 0.5) * step * 1.15),
      );
      // Finer powdery puffs so mounds read as soft wispy snow rather than large dots.
      const size =
        layerFraction < 0.5 ? 1.7 + jitter() * 1.3 : 1.1 + jitter() * 1.2;
      const minY = Math.max(1.2, size * 0.65);
      const jitterY = (jitter() - 0.5) * 1.8;
      const offsetY = Math.max(
        minY,
        Math.min(
          targetHeight + 1.0,
          minY + layerFraction * Math.max(0, targetHeight - minY) + jitterY,
        ),
      );
      const tone: 0 | 1 = jitter() < 0.6 ? 0 : 1;

      flakes.push({
        rimId: rim.id,
        offsetX,
        offsetY,
        size,
        tone,
      });
    }
  }

  return flakes;
}

/**
 * Spawns a loose wispy snow particle spilling off the left or right rounded
 * shoulder of a hero search pill to tumble gently downward.
 */
export function spawnRimSpillFlake(
  rim: SnowRim,
  jitter: () => number = Math.random,
): StirredFlake {
  const side: -1 | 1 = jitter() < 0.5 ? -1 : 1;
  const shoulderOffset = jitter() * 16;
  const x =
    side === -1
      ? rim.left - 2 + shoulderOffset
      : rim.right + 2 - shoulderOffset;
  const y = rim.top - 0.8 - jitter() * 3.5;
  const impulseX = side * (12 + jitter() * 22);
  const impulseY = -3 + jitter() * 12;
  const size = 1.2 + jitter() * 1.5;
  const tone: 0 | 1 = jitter() < 0.6 ? 0 : 1;

  return { x, y, impulseX, impulseY, size, tone };
}

/** Maximum number of settled flakes allowed on a single rim. */
export function rimCapacity(rim: SnowRim): number {
  const span = rim.right - rim.left;
  if (rim.isHero) {
    return Math.min(420, Math.max(120, Math.floor(span * 0.75)));
  }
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
    const span = rim.right - rim.left;
    const offsetX = x - rim.left;
    const targetTopOffset = rim.isHero ? heroMoundHeight(offsetX / span) : 0;
    const landingTop = rim.top - targetTopOffset;

    if (prevY > rim.top + 2 || nextY < landingTop - 1) {
      continue;
    }

    let rimCount = 0;
    let localCount = 0;
    let maxLocalOffsetY = 0;
    for (const flake of settled) {
      if (flake.rimId !== rim.id) {
        continue;
      }
      rimCount++;
      if (Math.abs(flake.offsetX - offsetX) <= LOCAL_BUCKET_PX) {
        localCount++;
        if (flake.offsetY > maxLocalOffsetY) {
          maxLocalOffsetY = flake.offsetY;
        }
      }
    }

    if (rimCount >= rimCapacity(rim)) {
      return null;
    }

    if (rim.isHero) {
      if (targetTopOffset < 0.6 || maxLocalOffsetY >= targetTopOffset + 1.5) {
        return null;
      }
      const nextOffsetY =
        localCount === 0
          ? 0.8
          : Math.min(targetTopOffset + 1, maxLocalOffsetY + 1.8);
      return {
        rimId: rim.id,
        offsetX,
        offsetY: nextOffsetY,
        size,
        tone,
      };
    }

    if (localCount >= MAX_LOCAL_FLAKES) {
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
 * Gently peels outer/top settled flakes near the pointer back into the air,
 * capping removals at `maxStirred` so no settled flake is ever deleted without
 * a corresponding visible puff particle.
 */
export function stirFlakesNearPointer(
  pointer: PointerSample,
  rims: readonly SnowRim[],
  settled: readonly SettledFlake[],
  jitter: () => number = Math.random,
  maxStirred: number = MAX_STIR_PER_EVENT,
): { remaining: SettledFlake[]; stirred: StirredFlake[] } {
  if (settled.length === 0 || rims.length === 0 || maxStirred <= 0) {
    return { remaining: [...settled], stirred: [] };
  }
  const rimById = new Map<number, SnowRim>();
  for (const rim of rims) {
    rimById.set(rim.id, rim);
  }

  // Track the local top surface height per horizontal bucket on each rim so
  // brushing peels outer/top flakes first instead of erasing deep buried snow.
  const localSurface = new Map<string, number>();
  for (const flake of settled) {
    const bucket = Math.floor(flake.offsetX / LOCAL_BUCKET_PX);
    const key = `${String(flake.rimId)}:${String(bucket)}`;
    const prev = localSurface.get(key) ?? 0;
    if (flake.offsetY > prev) {
      localSurface.set(key, flake.offsetY);
    }
  }

  interface Candidate {
    readonly flake: SettledFlake;
    readonly x: number;
    readonly y: number;
    readonly dx: number;
    readonly dist: number;
    readonly proximity: number;
    readonly depthFromTop: number;
    readonly peelChance: number;
  }

  const remaining: SettledFlake[] = [];
  const candidates: Candidate[] = [];

  for (const flake of settled) {
    const rim = rimById.get(flake.rimId);
    if (rim === undefined) {
      remaining.push(flake);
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

    const bucket = Math.floor(flake.offsetX / LOCAL_BUCKET_PX);
    const key = `${String(flake.rimId)}:${String(bucket)}`;
    const surfaceY = localSurface.get(key) ?? flake.offsetY;
    const depthFromTop = Math.max(0, surfaceY - flake.offsetY);
    const proximity = 1 - dist / STIR_RADIUS_PX;

    let peelChance = 0;
    if (depthFromTop <= 2.5) {
      peelChance = 0.28 + proximity * 0.48;
    } else if (depthFromTop <= 5.5) {
      peelChance = 0.06 + proximity * 0.14;
    }

    if (peelChance <= 0) {
      remaining.push(flake);
      continue;
    }

    candidates.push({
      flake,
      x,
      y,
      dx,
      dist,
      proximity,
      depthFromTop,
      peelChance,
    });
  }

  if (candidates.length === 0) {
    return { remaining, stirred: [] };
  }

  // Peel outermost/topmost flakes closest to the pointer first.
  candidates.sort(
    (a, b) => a.depthFromTop - b.depthFromTop || a.dist - b.dist,
  );

  const stirred: StirredFlake[] = [];
  const clampedPointerVx = Math.max(-220, Math.min(220, pointer.vx));
  const clampedPointerVy = Math.max(-160, Math.min(160, pointer.vy ?? 0));

  for (const candidate of candidates) {
    if (stirred.length >= maxStirred || jitter() >= candidate.peelChance) {
      remaining.push(candidate.flake);
      continue;
    }

    const outward =
      candidate.dx === 0
        ? (jitter() - 0.5) * 18
        : Math.sign(candidate.dx) * 14;
    const impulseX =
      clampedPointerVx * (0.34 + candidate.proximity * 0.16) +
      outward * (0.25 + candidate.proximity * 0.4) +
      (jitter() - 0.5) * 20;
    const impulseY =
      -(18 + candidate.proximity * 32 + jitter() * 16) +
      clampedPointerVy * 0.12;

    stirred.push({
      x: candidate.x,
      y: candidate.y,
      impulseX,
      impulseY,
      size: candidate.flake.size,
      tone: candidate.flake.tone,
    });
  }

  return { remaining, stirred };
}
