import type { ActiveSeason } from "../../domain/season/season.ts";

export const SEASON_OPT_OUT_KEY = "madgrades-season-off";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  spin: number;
  angle: number;
  tone: 0 | 1;
}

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
      size: 1.5 + Math.random() * 2,
      phase,
      spin: 0.4 + Math.random() * 0.5,
      angle,
      tone,
    };
  }
  if (season === "spring") {
    return {
      x,
      y,
      vx: 10 + Math.random() * 14,
      vy: 16 + Math.random() * 16,
      size: 2.8 + Math.random() * 2,
      phase,
      spin: 0.6 + Math.random() * 0.8,
      angle,
      tone,
    };
  }
  return {
    x,
    y,
    vx: 4 + Math.random() * 8,
    vy: 12 + Math.random() * 14,
    size: 2.2 + Math.random() * 1.8,
    phase,
    spin: 1.4 + Math.random() * 1.4,
    angle,
    tone,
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
  let frameId: number | null = null;
  let lastTime = 0;
  let elapsed = 0;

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
    if (particles.length === 0) {
      particles = Array.from({ length: targetCount }, () =>
        spawnParticle(season, width, height, true),
      );
    } else if (particles.length > targetCount) {
      particles.length = targetCount;
    } else {
      while (particles.length < targetCount) {
        particles.push(spawnParticle(season, width, height, true));
      }
    }
  }

  function stop(): void {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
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
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p === undefined) {
        continue;
      }
      const sway = Math.sin(elapsed * p.spin + p.phase) * p.vx;
      p.x += sway * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      if (p.y > height + 12 || p.x < -16 || p.x > width + 16) {
        particles[i] = spawnParticle(season, width, height, false);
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

  window.addEventListener("resize", () => {
    if (!optedOut && !reducedMotion.matches) {
      resize();
    }
  });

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
