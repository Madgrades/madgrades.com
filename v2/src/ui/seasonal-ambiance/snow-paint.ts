// Settled snow on a light page: white shapes with a very soft cool shadow,
// so they read as snow on a white roof rather than grey specks. Each shape
// is filled once, so the shadow traces only its outline, never the overlaps
// inside it.

/** One snowflake's ellipse, in canvas pixels. */
export interface SnowBlob {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}

/** Shadow blur in CSS pixels; canvases leave this much room above snow. */
export const SNOW_SHADOW_PX = 1.5;

function withSoftShadow(
  ctx: CanvasRenderingContext2D,
  shadow: string,
  fill: string,
  paint: () => void,
): void {
  // Shadow blur ignores the canvas transform, so it is scaled to the
  // device pixel ratio here.
  const scale = ctx.getTransform().a;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.fillStyle = fill;
  ctx.shadowColor = shadow;
  ctx.shadowBlur = SNOW_SHADOW_PX * scale;
  ctx.shadowOffsetY = 0.5 * scale;
  paint();
  ctx.restore();
}

/** Paints a drift of blobs (the search box mounds) as one white shape. */
export function paintSnowBlobs(
  ctx: CanvasRenderingContext2D,
  blobs: readonly SnowBlob[],
  fill: string,
  shadow: string,
): void {
  if (blobs.length === 0) {
    return;
  }
  withSoftShadow(ctx, shadow, fill, () => {
    ctx.beginPath();
    for (const blob of blobs) {
      ctx.moveTo(blob.x + blob.rx, blob.y);
      ctx.ellipse(blob.x, blob.y, blob.rx, blob.ry, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  });
}

/**
 * Paints a thin cap resting on a flat edge at `baseY`: a smooth contour
 * through each bucket's height, down to the edge where a bucket is empty,
 * so it reads as one crisp line of snow rather than a row of beads.
 */
export function paintSnowCap(
  ctx: CanvasRenderingContext2D,
  cap: {
    readonly left: number;
    readonly step: number;
    readonly baseY: number;
    readonly heights: readonly number[];
  },
  fill: string,
  shadow: string,
): void {
  const { left, step, baseY, heights } = cap;
  if (heights.every((height) => height <= 0)) {
    return;
  }
  // The top contour, down to the edge where a bucket is empty.
  const contour = () => {
    ctx.beginPath();
    ctx.moveTo(left, baseY);
    let prevX = left;
    let prevY = baseY;
    heights.forEach((height, index) => {
      const x = left + (index + 0.5) * step;
      const y = baseY - height;
      // Through the midpoint of each pair of points, for a smooth top.
      ctx.quadraticCurveTo(prevX, prevY, (prevX + x) / 2, (prevY + y) / 2);
      prevX = x;
      prevY = y;
    });
    const right = left + heights.length * step;
    ctx.quadraticCurveTo(
      prevX,
      prevY,
      (prevX + right) / 2,
      (prevY + baseY) / 2,
    );
    ctx.lineTo(right, baseY);
  };
  withSoftShadow(ctx, shadow, fill, () => {
    contour();
    ctx.closePath();
    ctx.fill();
  });
  // A crisp 1px line along the top, so white snow holds its shape on a
  // light page; left open so no line runs along the surface itself.
  ctx.save();
  ctx.strokeStyle = shadow;
  ctx.lineWidth = 1;
  contour();
  ctx.stroke();
  ctx.restore();
}
