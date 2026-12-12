import {
  ambianceActive,
  parseAmbiancePreference,
  type ActiveSeason,
  type AmbiancePreference,
} from "../../domain/season/season.ts";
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
  MAX_STIR_PER_EVENT,
  rimFromRect,
  seedHeroMounds,
  spawnRimSpillFlake,
  stirFlakesNearPointer,
  trySettleFlake,
  type SettledFlake,
  type SnowRim,
  type StirredFlake,
} from "./snow-rim.ts";
import type { SnowLedges } from "./snow-ledges.ts";
import { paintSnowBlobs, type SnowBlob } from "./snow-paint.ts";

/**
 * The visitor's footer choice: "1" off, "0" on, absent for no choice
 * (parseAmbiancePreference). The name predates the on choice.
 */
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

const MAX_TRANSIENT_FLAKES = 96;
// Slow flakes look the same at 30 frames a second, and a phone draws half
// as many frames as at 60 (or a quarter on a 120 Hz screen).
const MIN_FRAME_MS = 1000 / 30 - 2;
const HERO_CANVAS_ABOVE_PX = 28;
const HERO_CANVAS_BELOW_PX = 8;
const HERO_CANVAS_HEIGHT_PX = HERO_CANVAS_ABOVE_PX + HERO_CANVAS_BELOW_PX;

interface HeroCanvasMount {
  box: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cssWidth: number;
  dpr: number;
  localLeft: number;
  localTop: number;
  span: number;
  rimId: number;
}

const seasonTokens: Record<ActiveSeason, readonly [string, string]> = {
  winter: ["--color-season-winter-1", "--color-season-winter-2"],
  spring: ["--color-season-spring-1", "--color-season-spring-2"],
  "new-year": ["--color-season-newyear-1", "--color-season-newyear-2"],
};

function isActiveSeason(value: string | undefined): value is ActiveSeason {
  return value === "winter" || value === "spring" || value === "new-year";
}

function readPreference(): AmbiancePreference {
  try {
    return parseAmbiancePreference(localStorage.getItem(SEASON_OPT_OUT_KEY));
  } catch {
    // Private windows may refuse storage; fall back to the season's default.
    return null;
  }
}

function writePreference(on: boolean): void {
  try {
    localStorage.setItem(SEASON_OPT_OUT_KEY, on ? "0" : "1");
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

/**
 * The edge drawn around white snow on a light page, or `null` where snow
 * needs none (the dark theme, or a season without the token).
 */
function readSnowEdge(season: ActiveSeason): string | null {
  if (season !== "winter") {
    return null;
  }
  const edge = getComputedStyle(document.documentElement)
    .getPropertyValue("--color-season-winter-edge")
    .trim();
  return edge === "" || edge === "transparent" ? null : edge;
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
  edge: string | null,
  elapsed: number,
): void {
  // White flakes on a light page get a faint ring so they show on paper.
  if (season === "winter" && edge !== null) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size + 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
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

function drawHeroSettledFlakes(
  mount: HeroCanvasMount,
  settled: readonly SettledFlake[],
  colors: readonly [string, string],
  edge: string | null,
): void {
  const { ctx, cssWidth, localLeft, localTop, span, rimId } = mount;
  ctx.clearRect(0, 0, cssWidth, HERO_CANVAS_HEIGHT_PX);
  if (settled.length === 0 || span <= 0) {
    return;
  }

  // On a light page: one crisp white drift with a thin edge, no halo.
  if (edge !== null) {
    const blobs: SnowBlob[] = [];
    for (const flake of settled) {
      if (flake.rimId === rimId && flake.offsetX <= span) {
        blobs.push({
          x: localLeft + flake.offsetX,
          y: localTop - flake.offsetY,
          rx: flake.size * 1.05,
          ry: flake.size * 0.78,
        });
      }
    }
    paintSnowBlobs(ctx, blobs, colors[0], edge);
    return;
  }

  // First pass: soft wispy outer halos for particulate hero snow mounds.
  ctx.save();
  ctx.globalAlpha = 0.28;
  for (const flake of settled) {
    if (flake.rimId !== rimId || flake.offsetX > span) {
      continue;
    }
    const x = localLeft + flake.offsetX;
    const y = localTop - flake.offsetY;
    ctx.fillStyle = colors[flake.tone];
    ctx.beginPath();
    ctx.ellipse(x, y, flake.size * 1.85, flake.size * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Second pass: powdery cores for hero mounds.
  ctx.globalAlpha = 0.68;
  for (const flake of settled) {
    if (flake.rimId !== rimId || flake.offsetX > span) {
      continue;
    }
    const x = localLeft + flake.offsetX;
    const y = localTop - flake.offsetY;
    ctx.fillStyle = colors[flake.tone];
    ctx.beginPath();
    ctx.ellipse(x, y, flake.size * 1.05, flake.size * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeaderSettledFlakes(
  ctx: CanvasRenderingContext2D,
  rims: readonly SnowRim[],
  settled: readonly SettledFlake[],
  colors: readonly [string, string],
  edge: string | null,
): void {
  if (settled.length === 0 || rims.length === 0) {
    return;
  }
  const rimById = new Map<number, SnowRim>();
  for (const rim of rims) {
    if (!rim.isHero) {
      rimById.set(rim.id, rim);
    }
  }
  if (rimById.size === 0) {
    return;
  }

  if (edge !== null) {
    const blobs: SnowBlob[] = [];
    for (const flake of settled) {
      const rim = rimById.get(flake.rimId);
      if (rim !== undefined && rim.left + flake.offsetX <= rim.right) {
        blobs.push({
          x: rim.left + flake.offsetX,
          y: rim.top - flake.offsetY,
          rx: flake.size * 1.15,
          ry: flake.size * 0.8,
        });
      }
    }
    paintSnowBlobs(ctx, blobs, colors[0], edge);
    return;
  }

  ctx.save();
  ctx.globalAlpha = 1;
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
    ctx.fillStyle = colors[flake.tone];
    ctx.beginPath();
    ctx.ellipse(x, y, flake.size * 1.15, flake.size * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

interface SearchBoxScan {
  readonly rims: SnowRim[];
  readonly heroBox: {
    readonly box: HTMLElement;
    readonly rimId: number;
    readonly boxRect: DOMRect;
    readonly targetRect: DOMRect;
    readonly rim: SnowRim;
  } | null;
}

function readSearchBoxRims(
  viewportWidth: number,
  viewportHeight: number,
): SearchBoxScan {
  const boxes = document.querySelectorAll<HTMLElement>(".search-box");
  const rims: SnowRim[] = [];
  let heroBox: SearchBoxScan["heroBox"] = null;
  let id = 0;
  for (const box of boxes) {
    const target = box.querySelector<HTMLElement>(".search-box-input") ?? box;
    const targetRect = target.getBoundingClientRect();
    const isHero = box.closest(".home-hero") !== null;
    const rim = rimFromRect(
      id,
      targetRect,
      viewportWidth,
      viewportHeight,
      isHero,
    );
    if (rim !== null) {
      rims.push(rim);
      if (isHero && heroBox === null) {
        heroBox = {
          box,
          rimId: id,
          boxRect: box.getBoundingClientRect(),
          targetRect,
          rim,
        };
      }
    }
    id++;
  }
  return { rims, heroBox };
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
  // Taken on first use, so a season that starts off does no canvas work.
  let ctx: CanvasRenderingContext2D | null = null;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const toggles = document.querySelectorAll<HTMLButtonElement>(
    "[data-seasonal-toggle]",
  );

  let optedOut = !ambianceActive(
    readPreference(),
    canvas.dataset.seasonalDefault !== "off",
  );
  let colors = readColors(season);
  let snowEdge = readSnowEdge(season);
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
  let heroMount: HeroCanvasMount | null = null;
  let heroCanvasDirty = false;
  let spillTimer = 0.45;
  let frameId: number | null = null;
  // Snow on the header, cards, bars and headings: a lazy chunk loaded the
  // first time winter snow starts, so it costs nothing while snow is off.
  let ledges: SnowLedges | null = null;
  let ledgesLoading = false;
  let lastTime = 0;
  let elapsed = 0;
  let lastPointerX: number | null = null;
  let lastPointerY: number | null = null;
  let lastPointerTime = 0;

  function syncHeroMount(heroBox: SearchBoxScan["heroBox"]): void {
    if (heroBox === null) {
      return;
    }
    const { box, rimId, boxRect, targetRect, rim } = heroBox;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssWidth = Math.max(1, Math.round(boxRect.width));
    const localLeft = rim.left - boxRect.left;
    const localTop = targetRect.top - boxRect.top + HERO_CANVAS_ABOVE_PX;
    const span = rim.right - rim.left;

    if (heroMount?.box !== box) {
      heroMount?.canvas.remove();
      const existing = box.querySelector<HTMLCanvasElement>(
        "[data-hero-snow-canvas]",
      );
      const heroCanvas = existing ?? document.createElement("canvas");
      heroCanvas.className = "seasonal-hero-canvas";
      heroCanvas.setAttribute("data-hero-snow-canvas", "");
      heroCanvas.setAttribute("aria-hidden", "true");
      if (heroCanvas.parentElement !== box) {
        box.append(heroCanvas);
      }
      const heroCtx = heroCanvas.getContext("2d");
      if (heroCtx === null) {
        return;
      }
      heroCanvas.width = Math.round(cssWidth * dpr);
      heroCanvas.height = Math.round(HERO_CANVAS_HEIGHT_PX * dpr);
      heroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      heroMount = {
        box,
        canvas: heroCanvas,
        ctx: heroCtx,
        cssWidth,
        dpr,
        localLeft,
        localTop,
        span,
        rimId,
      };
      heroCanvasDirty = true;
      return;
    }

    if (heroMount.canvas.parentElement !== box) {
      box.append(heroMount.canvas);
    }

    const sizeChanged =
      heroMount.cssWidth !== cssWidth || heroMount.dpr !== dpr;
    const geometryChanged =
      sizeChanged ||
      Math.abs(heroMount.localLeft - localLeft) > 0.5 ||
      Math.abs(heroMount.localTop - localTop) > 0.5 ||
      Math.abs(heroMount.span - span) > 0.5 ||
      heroMount.rimId !== rimId;

    if (sizeChanged) {
      heroMount.canvas.width = Math.round(cssWidth * dpr);
      heroMount.canvas.height = Math.round(HERO_CANVAS_HEIGHT_PX * dpr);
      heroMount.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      heroMount.cssWidth = cssWidth;
      heroMount.dpr = dpr;
    }
    if (geometryChanged) {
      heroMount.localLeft = localLeft;
      heroMount.localTop = localTop;
      heroMount.span = span;
      heroMount.rimId = rimId;
      heroCanvasDirty = true;
    }
  }

  function refreshRims(): void {
    if (season !== "winter" || width === 0 || height === 0) {
      return;
    }
    const scan = readSearchBoxRims(width, height);
    rims = scan.rims;
    syncHeroMount(scan.heroBox);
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
          heroCanvasDirty = true;
        } else if (Math.abs(span - prevSpan) > 20) {
          settled = settled.filter((flake) => flake.rimId !== rim.id);
          settled.push(...seedHeroMounds(rim));
          seededHeroSpans.set(rim.id, span);
          heroCanvasDirty = true;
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
    if (heroMount !== null) {
      heroMount.ctx.clearRect(0, 0, heroMount.cssWidth, HERO_CANVAS_HEIGHT_PX);
      heroMount.canvas.remove();
      heroMount = null;
    }
    heroCanvasDirty = false;
    ledges?.stop();
    ledges = null;
    ctx?.clearRect(0, 0, width, height);
    canvas?.setAttribute("data-seasonal-active", "false");
  }

  function tick(now: number): void {
    if (ctx === null || document.hidden || optedOut || reducedMotion.matches) {
      frameId = null;
      return;
    }
    if (lastTime !== 0 && now - lastTime < MIN_FRAME_MS) {
      frameId = requestAnimationFrame(tick);
      return;
    }
    const dt = lastTime === 0 ? 0.016 : Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    ctx.clearRect(0, 0, width, height);
    if (season === "winter") {
      refreshRims();
      ledges?.edges();
      drawHeaderSettledFlakes(ctx, rims, settled, colors, snowEdge);
      if (heroCanvasDirty && heroMount !== null) {
        drawHeroSettledFlakes(heroMount, settled, colors, snowEdge);
        heroCanvasDirty = false;
      }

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

      if (season === "winter" && p.impulseY > -6) {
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
          if (heroMount !== null && landed.rimId === heroMount.rimId) {
            heroCanvasDirty = true;
          }
          if (p.transient) {
            particles.splice(i, 1);
          } else {
            particles[i] = spawnParticle(season, width, height, false);
          }
          continue;
        }
        if (ledges?.trySettle(p.x, prevY, p.y, p.size) === true) {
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
      drawParticle(ctx, season, p, colors[p.tone], snowEdge, elapsed);
    }
    ledges?.draw();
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
    ctx ??= canvas?.getContext("2d") ?? null;
    if (ctx === null) {
      return;
    }
    canvas?.setAttribute("data-seasonal-active", "true");
    if (season === "winter") {
      loadLedges();
    }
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

  function loadLedges(): void {
    if (ledges !== null || ledgesLoading) {
      return;
    }
    ledgesLoading = true;
    import("./snow-ledges.ts")
      .then(({ startSnowLedges }) => {
        ledgesLoading = false;
        // Snow may have been turned off while the chunk loaded.
        if (ledges === null && !optedOut && !reducedMotion.matches) {
          ledges = startSnowLedges(colors, snowEdge);
        }
      })
      .catch((error: unknown) => {
        // A failed chunk (offline, a new deploy) leaves the search box snow;
        // the next time snow starts tries again.
        ledgesLoading = false;
        console.warn("Snow ledges failed to load", error);
      });
  }

  toggles.forEach((button) => {
    button.addEventListener("click", () => {
      optedOut = !optedOut;
      writePreference(!optedOut);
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
        const vy =
          lastPointerY === null ? 0 : (event.clientY - lastPointerY) / dtSec;
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
        lastPointerTime = now;

        const transientCount = particles.reduce(
          (count, p) => count + (p.transient ? 1 : 0),
          0,
        );
        const availableBudget = Math.min(
          Math.max(0, MAX_TRANSIENT_FLAKES - transientCount),
          MAX_STIR_PER_EVENT,
        );
        if (availableBudget <= 0) {
          return;
        }

        const { remaining, stirred } = stirFlakesNearPointer(
          { x: event.clientX, y: event.clientY, vx, vy },
          rims,
          settled,
          Math.random,
          availableBudget,
        );
        if (stirred.length === 0) {
          return;
        }
        settled = remaining;
        heroCanvasDirty = true;
        for (const flake of stirred) {
          particles.push(particleFromStirred(flake));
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
    snowEdge = readSnowEdge(season);
    ledges?.setColors(colors, snowEdge);
    if (heroMount !== null) {
      heroCanvasDirty = true;
    }
  }).observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });

  // Defer the first frame so canvas setup stays out of initial paint.
  requestAnimationFrame(sync);
}
