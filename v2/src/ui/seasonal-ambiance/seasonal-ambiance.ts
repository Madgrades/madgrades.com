import type { ActiveSeason } from "../../domain/season/season.ts";
import {
  readSnapshot,
  restoreHeaderFlakes,
  restoreHeroFlakes,
  snapshotSnow,
  writeSnapshot,
  type RimInfo,
  type SavedFalling,
  type SnowSnapshot,
} from "./snow-persist.ts";
import {
  rimFromRect,
  seedHeroMounds,
  spawnRimSpillFlake,
  stirFlakesNearPointer,
  trySettleFlake,
  type SettledFlake,
  type SnowRim,
  type StirredFlake,
} from "./snow-rim.ts";

export const SEASON_OPT_OUT_KEY = "madgrades-season-off";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  impulseX: number;
  impulseY: number;
  size: number;
  phase: number;
  spin: number;
  angle: number;
  tone: 0 | 1;
  transient: boolean;
}

const MAX_TRANSIENT_FLAKES = 72;

const seasonTokens: Record<ActiveSeason, readonly [string, string]> = {
  winter: ["--color-season-winter-1", "--color-season-winter-2"],
  spring: ["--color-season-spring-1", "--color-season-spring-2"],
  "new-year": ["--color-season-newyear-1", "--color-season-newyear-2"],
};

function isActiveSeason(value: string | undefined): value is ActiveSeason {
  return value === "winter" || value === "spring" || value === "new-year";
}

function readOptOut(): boolean {
  try {
    return localStorage.getItem(SEASON_OPT_OUT_KEY) === "1";
  } catch {
    // Private windows may refuse storage; default to enabled.
    return false;
  }
}

function writeOptOut(off: boolean): void {
  try {
    if (off) {
      localStorage.setItem(SEASON_OPT_OUT_KEY, "1");
    } else {
      localStorage.removeItem(SEASON_OPT_OUT_KEY);
    }
  } catch {
    // Private windows may refuse storage; the toggle still works for the page.
  }
}

function readColors(season: ActiveSeason): readonly [string, string] {
  const styles = getComputedStyle(document.documentElement);
  const [first, second] = seasonTokens[season];
  return [
    styles.getPropertyValue(first).trim(),
    styles.getPropertyValue(second).trim(),
  ];
}

function spawnParticle(
  season: ActiveSeason,
  width: number,
  height: number,
  initial: boolean,
): Particle {
  const tone: 0 | 1 = Math.random() < 0.6 ? 0 : 1;
  const x = Math.random() * width;
  const y = initial ? Math.random() * height : -12;
  const phase = Math.random() * Math.PI * 2;
  const angle = Math.random() * Math.PI * 2;

  if (season === "winter") {
    return {
      x,
      y,
      vx: 6 + Math.random() * 10,
      vy: 18 + Math.random() * 20,
      impulseX: 0,
      impulseY: 0,
      size: 1.5 + Math.random() * 2,
      phase,
      spin: 0.4 + Math.random() * 0.5,
      angle,
      tone,
      transient: false,
    };
  }
  if (season === "spring") {
    return {
      x,
      y,
      vx: 10 + Math.random() * 14,
      vy: 16 + Math.random() * 16,
      impulseX: 0,
      impulseY: 0,
      size: 2.8 + Math.random() * 2,
      phase,
      spin: 0.6 + Math.random() * 0.8,
      angle,
      tone,
      transient: false,
    };
  }
  return {
    x,
    y,
    vx: 4 + Math.random() * 8,
    vy: 12 + Math.random() * 14,
    impulseX: 0,
    impulseY: 0,
    size: 2.2 + Math.random() * 1.8,
    phase,
    spin: 1.4 + Math.random() * 1.4,
    angle,
    tone,
    transient: false,
  };
}

function particleFromStirred(stirred: StirredFlake): Particle {
  return {
    x: stirred.x,
    y: stirred.y,
    vx: 8 + Math.random() * 12,
    vy: 18 + Math.random() * 18,
    impulseX: stirred.impulseX,
    impulseY: stirred.impulseY,
    size: stirred.size,
    phase: Math.random() * Math.PI * 2,
    spin: 0.5 + Math.random() * 0.6,
    angle: Math.random() * Math.PI * 2,
    tone: stirred.tone,
    transient: true,
  };
}

function particleFromSaved(
  saved: SavedFalling,
  width: number,
  height: number,
): Particle {
  return {
    x: saved.fx * width,
    y: saved.fy * height,
    vx: 6 + Math.random() * 10,
    vy: 18 + Math.random() * 20,
    impulseX: 0,
    impulseY: 0,
    size: saved.size,
    phase: Math.random() * Math.PI * 2,
    spin: 0.4 + Math.random() * 0.5,
    angle: Math.random() * Math.PI * 2,
    tone: saved.tone,
    transient: false,
  };
}

function drawParticle(
  ctx: CanvasRenderingContext2D,
  season: ActiveSeason,
  p: Particle,
  color: string,
  elapsed: number,
): void {
  ctx.fillStyle = color;
  if (season === "winter") {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (season === "spring") {
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const twinkle =
      0.45 + 0.55 * Math.abs(Math.sin(elapsed * p.spin + p.phase));
    ctx.globalAlpha = twinkle;
    const r = p.size;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.35, -r * 0.35);
    ctx.lineTo(r, 0);
    ctx.lineTo(r * 0.35, r * 0.35);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.35, r * 0.35);
    ctx.lineTo(-r, 0);
    ctx.lineTo(-r * 0.35, -r * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSettledFlakes(
  ctx: CanvasRenderingContext2D,
  rims: readonly SnowRim[],
  settled: readonly SettledFlake[],
  colors: readonly [string, string],
): void {
  if (settled.length === 0 || rims.length === 0) {
    return;
  }
  const rimById = new Map<number, SnowRim>();
  for (const rim of rims) {
    rimById.set(rim.id, rim);
  }

  // First pass: soft wispy outer halos for particulate hero snow mounds.
  ctx.save();
  ctx.globalAlpha = 0.28;
  for (const flake of settled) {
    const rim = rimById.get(flake.rimId);
    if (!rim?.isHero) {
      continue;
    }
    const x = rim.left + flake.offsetX;
    if (x > rim.right) {
      continue;
    }
    const y = rim.top - flake.offsetY;
    ctx.fillStyle = colors[flake.tone];
    ctx.beginPath();
    ctx.ellipse(x, y, flake.size * 1.85, flake.size * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Second pass: powdery cores for hero mounds and subtle flakes for header rims.
  for (const flake of settled) {
    const rim = rimById.get(flake.rimId);
    if (rim === undefined) {
      continue;
    }
    const x = rim.left + flake.offsetX;
    if (x > rim.right) {
      continue;
    }
    const y = rim.top - flake.offsetY;
    ctx.globalAlpha = rim.isHero ? 0.68 : 1;
    ctx.fillStyle = colors[flake.tone];
    ctx.beginPath();
    if (rim.isHero) {
      ctx.ellipse(
        x,
        y,
        flake.size * 1.05,
        flake.size * 0.78,
        0,
        0,
        Math.PI * 2,
      );
    } else {
      ctx.ellipse(x, y, flake.size * 1.15, flake.size * 0.8, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();
}

function readSearchBoxRims(
  viewportWidth: number,
  viewportHeight: number,
): SnowRim[] {
  const boxes = document.querySelectorAll<HTMLElement>(".search-box");
  const rims: SnowRim[] = [];
  let id = 0;
  for (const box of boxes) {
    const target = box.querySelector<HTMLElement>(".search-box-input") ?? box;
    const rect = target.getBoundingClientRect();
    const isHero = box.closest(".home-hero") !== null;
    const rim = rimFromRect(id, rect, viewportWidth, viewportHeight, isHero);
    if (rim !== null) {
      rims.push(rim);
    }
    id++;
  }
  return rims;
}

/**
 * Starts the seasonal ambient canvas effect and binds any footer opt-out
 * toggles. Strictly disabled under `prefers-reduced-motion: reduce` and
 * paused whenever the page is hidden.
 */
export function initSeasonalAmbiance(): void {
  const canvas = document.querySelector<HTMLCanvasElement>(
    "[data-seasonal-canvas]",
  );
  if (canvas === null) {
    return;
  }
  const rawSeason = canvas.dataset.season;
  if (!isActiveSeason(rawSeason)) {
    return;
  }
  const season: ActiveSeason = rawSeason;
  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    return;
  }

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const toggles = document.querySelectorAll<HTMLButtonElement>(
    "[data-seasonal-toggle]",
  );

  let optedOut = readOptOut();
  let colors = readColors(season);
  let width = 0;
  let height = 0;
  let particles: Particle[] = [];
  let rims: SnowRim[] = [];
  let settled: SettledFlake[] = [];
  let savedSnapshot: SnowSnapshot | null =
    season === "winter" ? readSnapshot() : null;
  let restoredFalling = false;
  const rimInfo = new Map<number, RimInfo>();
  const seededHeroSpans = new Map<number, number>();
  const restoredHeaderRims = new Set<number>();
  let spillTimer = 0.45;
  let frameId: number | null = null;
  let lastTime = 0;
  let elapsed = 0;
  let lastPointerX: number | null = null;
  let lastPointerTime = 0;

  function refreshRims(): void {
    if (season !== "winter" || width === 0 || height === 0) {
      return;
    }
    rims = readSearchBoxRims(width, height);
    for (const rim of rims) {
      const span = rim.right - rim.left;
      rimInfo.set(rim.id, { role: rim.isHero ? "hero" : "header", span });
      if (rim.isHero) {
        const prevSpan = seededHeroSpans.get(rim.id);
        if (prevSpan === undefined) {
          const savedHero = savedSnapshot?.hero ?? null;
          settled.push(
            ...(savedHero !== null
              ? restoreHeroFlakes(savedHero, rim)
              : seedHeroMounds(rim)),
          );
          seededHeroSpans.set(rim.id, span);
        } else if (Math.abs(span - prevSpan) > 20) {
          settled = settled.filter((flake) => flake.rimId !== rim.id);
          settled.push(...seedHeroMounds(rim));
          seededHeroSpans.set(rim.id, span);
        }
      } else if (!restoredHeaderRims.has(rim.id)) {
        restoredHeaderRims.add(rim.id);
        const savedHeader = savedSnapshot?.header ?? null;
        if (savedHeader !== null && savedHeader.length > 0) {
          settled.push(...restoreHeaderFlakes(savedHeader, rim));
        }
      }
    }
  }

  function resize(): void {
    if (canvas === null || ctx === null) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const targetCount = width < 768 ? 16 : 28;
    const base = particles.filter((p) => !p.transient);
    if (base.length === 0) {
      if (
        season === "winter" &&
        !restoredFalling &&
        savedSnapshot !== null &&
        savedSnapshot.falling.length > 0
      ) {
        restoredFalling = true;
        const restored = savedSnapshot.falling
          .slice(0, targetCount)
          .map((saved) => particleFromSaved(saved, width, height));
        while (restored.length < targetCount) {
          restored.push(spawnParticle(season, width, height, true));
        }
        particles = restored;
      } else {
        particles = Array.from({ length: targetCount }, () =>
          spawnParticle(season, width, height, true),
        );
      }
    } else if (base.length > targetCount) {
      particles = base.slice(0, targetCount);
    } else {
      while (base.length < targetCount) {
        base.push(spawnParticle(season, width, height, true));
      }
      particles = base;
    }
    refreshRims();
  }

  function stop(): void {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
    settled = [];
    savedSnapshot = null;
    rimInfo.clear();
    seededHeroSpans.clear();
    restoredHeaderRims.clear();
    particles = particles.filter((p) => !p.transient);
    ctx?.clearRect(0, 0, width, height);
    canvas?.setAttribute("data-seasonal-active", "false");
  }

  function tick(now: number): void {
    if (ctx === null || document.hidden || optedOut || reducedMotion.matches) {
      frameId = null;
      return;
    }
    const dt = lastTime === 0 ? 0.016 : Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    ctx.clearRect(0, 0, width, height);
    if (season === "winter") {
      refreshRims();
      drawSettledFlakes(ctx, rims, settled, colors);

      // Occasionally shed wispy loose snow off the rounded shoulders of hero mounds.
      spillTimer -= dt;
      if (spillTimer <= 0 && rims.length > 0 && settled.length > 0) {
        spillTimer = 0.35 + Math.random() * 0.55;
        let transientCount = particles.reduce(
          (count, p) => count + (p.transient ? 1 : 0),
          0,
        );
        for (const rim of rims) {
          if (!rim.isHero || transientCount >= MAX_TRANSIENT_FLAKES) {
            continue;
          }
          const hasHeroSnow = settled.some((flake) => flake.rimId === rim.id);
          if (!hasHeroSnow) {
            continue;
          }
          particles.push(particleFromStirred(spawnRimSpillFlake(rim)));
          transientCount++;
        }
      }
    }

    const drag = Math.exp(-2.2 * dt);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (p === undefined) {
        continue;
      }
      const prevY = p.y;
      const sway = Math.sin(elapsed * p.spin + p.phase) * p.vx;
      p.x += (sway + p.impulseX) * dt;
      p.y += (p.vy + p.impulseY) * dt;
      p.impulseX *= drag;
      p.impulseY *= drag;
      p.angle += p.spin * dt;

      if (season === "winter" && p.impulseY > -6 && rims.length > 0) {
        const landed = trySettleFlake(
          p.x,
          prevY,
          p.y,
          p.size,
          p.tone,
          rims,
          settled,
        );
        if (landed !== null) {
          settled.push(landed);
          if (p.transient) {
            particles.splice(i, 1);
          } else {
            particles[i] = spawnParticle(season, width, height, false);
          }
          continue;
        }
      }

      if (p.y > height + 12 || p.y < -48 || p.x < -16 || p.x > width + 16) {
        if (p.transient) {
          particles.splice(i, 1);
        } else {
          particles[i] = spawnParticle(season, width, height, false);
        }
        continue;
      }
      drawParticle(ctx, season, p, colors[p.tone], elapsed);
    }
    frameId = requestAnimationFrame(tick);
  }

  function sync(): void {
    const active = !optedOut && !reducedMotion.matches;
    toggles.forEach((button) => {
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (!active) {
      stop();
      return;
    }
    canvas?.setAttribute("data-seasonal-active", "true");
    if (!document.hidden && frameId === null) {
      if (width === 0 || height === 0) {
        resize();
      } else {
        refreshRims();
      }
      lastTime = 0;
      frameId = requestAnimationFrame(tick);
    }
  }

  toggles.forEach((button) => {
    button.addEventListener("click", () => {
      optedOut = !optedOut;
      writeOptOut(optedOut);
      sync();
    });
  });

  window.addEventListener(
    "resize",
    () => {
      if (!optedOut && !reducedMotion.matches) {
        resize();
      }
    },
    { passive: true },
  );

  if (season === "winter") {
    window.addEventListener(
      "pointermove",
      (event) => {
        if (optedOut || reducedMotion.matches || settled.length === 0) {
          return;
        }
        const now = performance.now();
        const dtSec =
          lastPointerTime === 0
            ? 0.016
            : Math.max((now - lastPointerTime) / 1000, 0.008);
        const vx =
          lastPointerX === null ? 0 : (event.clientX - lastPointerX) / dtSec;
        lastPointerX = event.clientX;
        lastPointerTime = now;

        const { remaining, stirred } = stirFlakesNearPointer(
          { x: event.clientX, y: event.clientY, vx },
          rims,
          settled,
        );
        if (stirred.length === 0) {
          return;
        }
        settled = remaining;
        let transientCount = particles.reduce(
          (count, p) => count + (p.transient ? 1 : 0),
          0,
        );
        for (const flake of stirred) {
          if (transientCount >= MAX_TRANSIENT_FLAKES) {
            break;
          }
          particles.push(particleFromStirred(flake));
          transientCount++;
        }
      },
      { passive: true },
    );

    window.addEventListener("pagehide", () => {
      if (optedOut || reducedMotion.matches || width === 0 || height === 0) {
        return;
      }
      const falling = particles.filter((p) => !p.transient);
      const snapshot = snapshotSnow(
        rimInfo,
        settled,
        falling,
        { width, height },
        savedSnapshot,
      );
      savedSnapshot = snapshot;
      writeSnapshot(snapshot);
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
    } else if (!optedOut && !reducedMotion.matches && frameId === null) {
      lastTime = 0;
      frameId = requestAnimationFrame(tick);
    }
  });

  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", sync);
  }

  new MutationObserver(() => {
    colors = readColors(season);
  }).observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });

  // Defer the first frame so canvas setup stays out of initial paint.
  requestAnimationFrame(sync);
}
