/** What the saved image of a grade chart shows. */
export interface ChartImage {
  readonly title: string;
  readonly series: readonly {
    readonly legend: string;
    readonly tone: "primary" | "compare";
    readonly bars: readonly {
      readonly grade: string;
      readonly share: number;
      readonly percent: string;
      readonly count: string;
    }[];
  }[];
}

/** Colors read from the page's theme, so the image matches what is shown. */
export interface ChartColors {
  readonly background: string;
  readonly text: string;
  readonly muted: string;
  readonly grid: string;
  readonly primary: string;
  readonly compare: string;
  readonly font: string;
}

/**
 * Fills a compared-series rectangle with a diagonal stripe pattern so paired
 * exports remain distinguishable without relying on color alone.
 */
function fillCompareRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  colors: ChartColors,
): void {
  context.fillStyle = colors.compare;
  context.fillRect(x, y, width, height);
  if (width <= 0 || height <= 0) {
    return;
  }
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.strokeStyle = colors.background;
  context.globalAlpha = 0.42;
  context.lineWidth = 3;
  const step = 10;
  for (let offset = -height; offset <= width; offset += step) {
    context.beginPath();
    context.moveTo(x + offset, y + height);
    context.lineTo(x + offset + height, y);
    context.stroke();
  }
  context.restore();
}

/**
 * Draws a grade chart on a canvas context the size of `width` by `height`,
 * as today's "Save image" exports it: title, axis, bars with their share
 * and count, and the legend.
 */
export function drawChart(
  context: CanvasRenderingContext2D,
  chart: ChartImage,
  colors: ChartColors,
  width: number,
  height: number,
): void {
  const left = 70;
  const right = width - 30;
  const top = 80;
  const bottom = height - 90;
  const plotHeight = bottom - top;
  context.fillStyle = colors.background;
  context.fillRect(0, 0, width, height);

  context.fillStyle = colors.text;
  context.textAlign = "center";
  context.font = `16px ${colors.font}`;
  context.fillText(chart.title, width / 2, 36);

  context.font = `12px ${colors.font}`;
  context.textAlign = "right";
  for (let tick = 0; tick <= 100; tick += 10) {
    const y = bottom - (tick / 100) * plotHeight;
    context.strokeStyle = colors.grid;
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(right, y);
    context.stroke();
    context.fillStyle = colors.text;
    context.fillText(String(tick), left - 8, y + 4);
  }

  const grades = chart.series[0]?.bars.map((b) => b.grade) ?? [];
  const groupWidth = (right - left) / Math.max(1, grades.length);
  const barWidth = Math.min(
    groupWidth * 0.48,
    (groupWidth * 0.8) / Math.max(1, chart.series.length),
  );
  context.textAlign = "center";
  chart.series.forEach((series, seriesIndex) => {
    series.bars.forEach((bar, gradeIndex) => {
      const offset = (seriesIndex - (chart.series.length - 1) / 2) * barWidth;
      const center = left + groupWidth * gradeIndex + groupWidth / 2 + offset;
      const barHeight = bar.share * plotHeight;
      const barX = center - barWidth / 2;
      const barY = bottom - barHeight;
      if (series.tone === "compare") {
        fillCompareRect(context, barX, barY, barWidth, barHeight, colors);
      } else {
        context.fillStyle = colors.primary;
        context.fillRect(barX, barY, barWidth, barHeight);
      }
      context.fillStyle = colors.text;
      context.font = `bold 12px ${colors.font}`;
      context.fillText(bar.percent, center, bottom - barHeight - 16);
      context.fillStyle = colors.muted;
      context.font = `10px ${colors.font}`;
      context.fillText(bar.count, center, bottom - barHeight - 4);
    });
  });

  context.fillStyle = colors.text;
  context.font = `13px ${colors.font}`;
  grades.forEach((grade, index) => {
    context.fillText(
      grade,
      left + groupWidth * index + groupWidth / 2,
      bottom + 20,
    );
  });

  let x = width / 2 - (chart.series.length * 220) / 2;
  chart.series.forEach((series) => {
    if (series.tone === "compare") {
      fillCompareRect(context, x, bottom + 45, 26, 13, colors);
    } else {
      context.fillStyle = colors.primary;
      context.fillRect(x, bottom + 45, 26, 13);
    }
    context.fillStyle = colors.text;
    context.textAlign = "left";
    context.fillText(series.legend, x + 34, bottom + 56);
    x += 220;
  });
}
