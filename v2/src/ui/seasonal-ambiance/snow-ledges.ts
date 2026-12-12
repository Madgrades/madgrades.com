// Winter snow settling on page surfaces beyond the search box: the header,
// card tops, grade chart bars and section headings. Loaded only while snow
// is on (a lazy chunk of seasonal-ambiance.ts), so its code and styles cost
// nothing to visitors who never see snow.
//
// Each ledge draws into its own small canvas placed in document coordinates,
// so settled snow scrolls with the page on the compositor and never lags or
// shifts layout. Only ledges near the viewport are tracked
// (IntersectionObserver), at most MAX_ACTIVE_LEDGES at once.

import { paintSnowCap } from "./snow-paint.ts";

/**
 * How a surface holds snow: a card or pill top, a thin cap (a bar top, the
 * wordmark), or a line of text.
 */
export type LedgeKind = "edge" | "thin" | "text";

interface LedgeTarget {
  readonly selector: string;
  readonly kind: LedgeKind;
}

/**
 * Surfaces snow settles on, in priority order. Bars only where their label
 * sits clear of the bar top (the unpaired course chart and the home chart).
 */
const LEDGE_TARGETS: readonly LedgeTarget[] = [
  { selector: ".site-header:not(.search-bar) .home .wordmark", kind: "thin" },
  { selector: ".site-header:not(.search-bar) .link.active", kind: "edge" },
  { selector: ".home-hero .bar", kind: "thin" },
  { selector: ".grade-chart:not(.paired) .bar", kind: "thin" },
  { selector: ".course-page .filters", kind: "edge" },
  { selector: ".ci-tile", kind: "edge" },
  { selector: ".offered-next-term .chip", kind: "edge" },
  { selector: ".promo-card", kind: "edge" },
  { selector: ".section-header h2", kind: "text" },
  { selector: ".chart-card > .head h2", kind: "text" },
  { selector: ".grade-chart > figcaption.title", kind: "text" },
];

// Per selector, so a long list (a course's 100+ instructor tiles) can't
// crowd out the surfaces after it; the first few of a list are on screen.
const MAX_PER_TARGET = 12;
export const MAX_ACTIVE_LEDGES = 16;
const BUCKET_PX = 4;
const PAD_PX = 4;
const LAYER_STEP_PX = 1.4;

interface KindShape {
  /** Flakes stacked per bucket at most, so drifts stay a thin rim. */
  readonly layers: number;
  /** Share of buckets dusted when a ledge first comes into view. */
  readonly dusting: number;
  /** Share of all slots that can ever fill. */
  readonly fill: number;
  /** Flake size multiplier. */
  readonly scale: number;
  /** Canvas height above the edge, in CSS pixels. */
  readonly height: number;
}

// Thin caps get one small layer: a bar's label sits 4px above its top, and
// the wordmark's letters sit just under its box.
const SHAPES: Record<LedgeKind, KindShape> = {
  edge: { layers: 2, dusting: 0.9, fill: 0.8, scale: 1, height: 10 },
  thin: { layers: 1, dusting: 0.9, fill: 1, scale: 0.7, height: 6 },
  text: { layers: 1, dusting: 0.8, fill: 1, scale: 0.8, height: 7 },
};

const HALO_PASS = { alpha: 0.45, width: 1.7, height: 1.1 };
const CORE_PASS = { alpha: 1, width: 1.15, height: 0.75 };

/** A ledge's top edge in document coordinates. */
export interface LedgeEdge {
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

/** A flake resting on a ledge, by bucket and stack layer. */
export interface LedgeFlake {
  readonly bucket: number;
  readonly layer: number;
  readonly jitter: number;
  readonly size: number;
  readonly tone: 0 | 1;
}

/**
 * The top edge snow can rest on, inset past rounded corners; `null` when the
 * box is too small or hidden (display: contents, a closed panel).
 */
export function ledgeEdge(
  kind: LedgeKind,
  rect: { left: number; top: number; width: number; height: number },
): LedgeEdge | null {
  if (rect.width < 16 || rect.height <= 0) {
    return null;
  }
  const inset =
    kind === "thin" ? 3 : kind === "text" ? 1 : Math.min(12, rect.width * 0.08);
  return {
    left: rect.left + inset,
    right: rect.left + rect.width - inset,
    top: rect.top,
  };
}

export function bucketCount(edge: LedgeEdge): number {
  return Math.max(1, Math.floor((edge.right - edge.left) / BUCKET_PX));
}

/** A light first dusting so a ledge looks snowed on as soon as it is seen. */
export function dustLedge(
  kind: LedgeKind,
  edge: LedgeEdge,
  random: () => number = Math.random,
): LedgeFlake[] {
  const shape = SHAPES[kind];
  const flakes: LedgeFlake[] = [];
  const buckets = bucketCount(edge);
  for (let bucket = 0; bucket < buckets; bucket++) {
    if (random() < shape.dusting) {
      flakes.push(makeFlake(kind, bucket, 0, 1.6 + random() * 1.4, random));
    }
  }
  return flakes;
}

function makeFlake(
  kind: LedgeKind,
  bucket: number,
  layer: number,
  size: number,
  random: () => number,
): LedgeFlake {
  return {
    bucket,
    layer,
    jitter: random(),
    size: Math.min(3, size) * SHAPES[kind].scale,
    tone: random() < 0.6 ? 0 : 1,
  };
}

/**
 * Lands a falling flake at document x on a ledge: it stacks on its bucket
 * up to the kind's layer limit. Returns `null` when the ledge is full there.
 */
export function landOnLedge(
  kind: LedgeKind,
  edge: LedgeEdge,
  flakes: readonly LedgeFlake[],
  x: number,
  size: number,
  random: () => number = Math.random,
): LedgeFlake | null {
  const shape = SHAPES[kind];
  const buckets = bucketCount(edge);
  const bucket = Math.floor((x - edge.left) / BUCKET_PX);
  if (bucket < 0 || bucket >= buckets) {
    return null;
  }
  if (flakes.length >= Math.floor(buckets * shape.layers * shape.fill)) {
    return null;
  }
  let layer = 0;
  for (const flake of flakes) {
    if (flake.bucket === bucket) {
      layer++;
    }
  }
  if (layer >= shape.layers) {
    return null;
  }
  return makeFlake(kind, bucket, layer, size, random);
}

/**
 * The cap's height over each bucket: its top flake's layer plus its size,
 * and 0 over empty buckets, so the cap dips to the edge between drifts.
 */
export function capHeights(
  kind: LedgeKind,
  edge: LedgeEdge | null,
  flakes: readonly LedgeFlake[],
): number[] {
  if (edge === null) {
    return [];
  }
  const heights = new Array<number>(bucketCount(edge)).fill(0);
  const scale = SHAPES[kind].scale;
  for (const flake of flakes) {
    const top = flake.layer * LAYER_STEP_PX + flake.size * 1.3 + 0.6 * scale;
    if (top > (heights[flake.bucket] ?? 0)) {
      heights[flake.bucket] = top;
    }
  }
  return heights;
}

/** The first line of a heading's text, so snow never floats past its end. */
function firstLineRect(element: Element): DOMRect | null {
  const range = document.createRange();
  range.selectNodeContents(element);
  const rects = [...range.getClientRects()].filter(
    (rect) => rect.width > 0 && rect.height > 0,
  );
  const first = rects[0];
  if (first === undefined) {
    return null;
  }
  const top = Math.min(...rects.map((rect) => rect.top));
  const line = rects.filter((rect) => rect.top < top + first.height / 2);
  // Kept inside the element's own box, so a visually hidden caption (text
  // overflowing a clipped 1px box) gets no snow.
  const box = element.getBoundingClientRect();
  const left = Math.max(box.left, Math.min(...line.map((rect) => rect.left)));
  const right = Math.min(
    box.right,
    Math.max(...line.map((rect) => rect.right)),
  );
  return new DOMRect(left, top, Math.max(0, right - left), first.height);
}

interface Ledge {
  readonly element: Element;
  readonly kind: LedgeKind;
  edge: LedgeEdge | null;
  flakes: LedgeFlake[];
  canvas: HTMLCanvasElement | null;
  dirty: boolean;
}

/** A ledge's top edge in viewport coordinates, for the falling flakes. */
export interface ViewportLedge {
  readonly index: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

export interface SnowLedges {
  /** Visible ledges for this frame, in viewport coordinates. */
  readonly edges: () => readonly ViewportLedge[];
  /** Lands a flake crossing a ledge edge this frame; true when it settled. */
  readonly trySettle: (
    x: number,
    prevY: number,
    nextY: number,
    size: number,
  ) => boolean;
  /** Redraws ledges that changed since the last frame. */
  readonly draw: () => void;
  readonly setColors: (
    colors: readonly [string, string],
    edge: string | null,
  ) => void;
  readonly stop: () => void;
}

/** Finds the page's ledges and starts tracking the ones on screen. */
export function startSnowLedges(
  initialColors: readonly [string, string],
  initialEdge: string | null,
): SnowLedges {
  let colors = initialColors;
  let edge = initialEdge;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const ledges: Ledge[] = [];
  const seen = new Set<Element>();
  for (const { selector, kind } of LEDGE_TARGETS) {
    const elements = [...document.querySelectorAll(selector)];
    for (const element of elements.slice(0, MAX_PER_TARGET)) {
      if (seen.has(element)) {
        continue;
      }
      seen.add(element);
      ledges.push({
        element,
        kind,
        edge: null,
        flakes: [],
        canvas: null,
        dirty: false,
      });
    }
  }
  const byElement = new Map(ledges.map((ledge) => [ledge.element, ledge]));
  const near = new Set<Ledge>();
  let active: Ledge[] = [];
  let viewport: ViewportLedge[] = [];
  // The layer's page position, so each frame turns ledges into viewport
  // coordinates from the scroll offset alone, with no layout read.
  let layerPageX = 0;
  let layerPageY = 0;

  // A zero-size layer at the document's origin: children placed in page
  // coordinates scroll with the page, never take part in layout, and sit
  // under the header's menu and every dialog.
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.setAttribute("data-snow-ledges", "");
  layer.style.cssText =
    "position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:14";
  document.body.append(layer);

  function measure(ledge: Ledge, originX: number, originY: number): void {
    const rect =
      ledge.kind === "text"
        ? firstLineRect(ledge.element)
        : ledge.element.getBoundingClientRect();
    const edge =
      rect === null
        ? null
        : ledgeEdge(ledge.kind, {
            left: rect.left - originX,
            top: rect.top - originY,
            width: rect.width,
            height: rect.height,
          });
    const previous = ledge.edge;
    ledge.edge = edge;
    if (edge === null) {
      ledge.canvas?.style.setProperty("display", "none");
      return;
    }
    const width = edge.right - edge.left;
    const resized =
      previous === null || Math.abs(previous.right - previous.left - width) > 8;
    if (resized) {
      ledge.flakes = dustLedge(ledge.kind, edge);
    }
    const canvas = ledge.canvas ?? createCanvas(ledge);
    const height = SHAPES[ledge.kind].height;
    const cssWidth = Math.ceil(width + PAD_PX * 2);
    if (resized || canvas.width !== Math.round(cssWidth * dpr)) {
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${String(cssWidth)}px`;
      canvas.style.height = `${String(height)}px`;
    }
    canvas.style.transform = `translate(${String(edge.left - PAD_PX)}px,${String(edge.top - height)}px)`;
    canvas.style.display = "block";
    ledge.dirty = true;
  }

  function createCanvas(ledge: Ledge): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;left:0;top:0";
    layer.append(canvas);
    ledge.canvas = canvas;
    return canvas;
  }

  function remeasure(): void {
    // The layer's own position is the document origin, whatever margins or
    // positioning the body has.
    const origin = layer.getBoundingClientRect();
    layerPageX = origin.left + window.scrollX;
    layerPageY = origin.top + window.scrollY;
    for (const ledge of active) {
      measure(ledge, origin.left, origin.top);
    }
  }

  function chooseActive(): void {
    const next = ledges
      .filter((ledge) => near.has(ledge))
      .slice(0, MAX_ACTIVE_LEDGES);
    for (const ledge of active) {
      if (!next.includes(ledge)) {
        resizes.unobserve(ledge.element);
      }
    }
    for (const ledge of next) {
      if (!active.includes(ledge)) {
        // Observing fires once at once, which measures the ledge.
        resizes.observe(ledge.element);
      }
    }
    active = next;
  }

  // Size changes of a ledge (a bar growing) or of the page (content above
  // moving it) re-measure the ledges on screen; layout is already clean here.
  const resizes = new ResizeObserver(remeasure);
  resizes.observe(document.body);
  const visibility = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const ledge = byElement.get(entry.target);
        if (ledge === undefined) {
          continue;
        }
        if (entry.isIntersecting) {
          near.add(ledge);
        } else {
          near.delete(ledge);
        }
      }
      chooseActive();
    },
    { rootMargin: "48px 0px" },
  );
  for (const ledge of ledges) {
    visibility.observe(ledge.element);
  }

  function edges(): readonly ViewportLedge[] {
    const originX = layerPageX - window.scrollX;
    const originY = layerPageY - window.scrollY;
    viewport = [];
    active.forEach((ledge, index) => {
      if (ledge.edge !== null) {
        viewport.push({
          index,
          left: ledge.edge.left + originX,
          right: ledge.edge.right + originX,
          top: ledge.edge.top + originY,
        });
      }
    });
    return viewport;
  }

  function trySettle(
    x: number,
    prevY: number,
    nextY: number,
    size: number,
  ): boolean {
    for (const edge of viewport) {
      if (
        x < edge.left ||
        x > edge.right ||
        prevY > edge.top + 1 ||
        nextY < edge.top - 1
      ) {
        continue;
      }
      const ledge = active[edge.index];
      if (ledge?.edge == null) {
        continue;
      }
      const landed = landOnLedge(
        ledge.kind,
        ledge.edge,
        ledge.flakes,
        x - edge.left + ledge.edge.left,
        size,
      );
      if (landed === null) {
        return false;
      }
      ledge.flakes.push(landed);
      ledge.dirty = true;
      return true;
    }
    return false;
  }

  function drawLedge(ledge: Ledge): void {
    const canvas = ledge.canvas;
    const ctx = canvas?.getContext("2d");
    if (canvas == null || ctx == null) {
      return;
    }
    const height = SHAPES[ledge.kind].height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Each flake rests on the edge or the flake under it, never below the
    // edge, so it can't cover the surface's own content.
    const blobAt = (flake: LedgeFlake, rx: number, ry: number) => ({
      x: PAD_PX + (flake.bucket + 0.15 + flake.jitter * 0.7) * BUCKET_PX,
      y: height - ry - flake.layer * LAYER_STEP_PX,
      rx,
      ry,
    });
    if (edge !== null) {
      // On a light page: one crisp white cap with a soft shadow.
      paintSnowCap(
        ctx,
        {
          left: PAD_PX,
          step: BUCKET_PX,
          baseY: height,
          heights: capHeights(ledge.kind, ledge.edge, ledge.flakes),
        },
        colors[0],
        edge,
      );
      return;
    }
    // On a dark page: a faint wide halo, then the cores, as on the home
    // search box drift. Thin caps skip the halo.
    const passes = ledge.kind === "thin" ? [CORE_PASS] : [HALO_PASS, CORE_PASS];
    for (const pass of passes) {
      ctx.globalAlpha = pass.alpha;
      for (const flake of ledge.flakes) {
        const { x, y, rx, ry } = blobAt(
          flake,
          flake.size * pass.width,
          flake.size * pass.height,
        );
        ctx.fillStyle = colors[flake.tone];
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function draw(): void {
    for (const ledge of active) {
      if (ledge.dirty) {
        ledge.dirty = false;
        drawLedge(ledge);
      }
    }
  }

  return {
    edges,
    trySettle,
    draw,
    setColors(nextColors, nextEdge) {
      colors = nextColors;
      edge = nextEdge;
      for (const ledge of active) {
        ledge.dirty = true;
      }
    },
    stop() {
      visibility.disconnect();
      resizes.disconnect();
      layer.remove();
    },
  };
}
