import { formatAxisTicks } from "../../i18n/axis-ticks.ts";
import { formatWholePercent } from "../../i18n/format.ts";
import type { Locale } from "../../i18n/locale.ts";
import { gpaAxis, zoomedGpaAxis } from "../gpa-chart/gpa-scale.ts";
import { axisMax, axisTicks } from "../grade-chart/grade-axis.ts";

/** What the saved image of a grade distribution chart shows. */
export interface GradeChartImage {
  readonly kind: "grades";
  /** The page the image came from and its source, printed in a corner. */
  readonly credit: string;
  /** The page's language, for the axis's tick labels. */
  readonly locale: Locale;
  readonly title: string;
  readonly subtitle?: string | undefined;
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

/** What the saved image of a GPA over time chart shows. */
export interface GpaChartImage {
  readonly kind: "gpa";
  /** The page the image came from and its source, printed in a corner. */
  readonly credit: string;
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly axisLabel: string;
  /** The page's language, for the axis's tick labels. */
  readonly locale: Locale;
  readonly terms: readonly string[];
  readonly series: readonly {
    readonly legend: string;
    readonly tone: "primary" | "compare";
    readonly values: readonly (number | null)[];
  }[];
}

/** What the saved image of a count per term chart (students enrolled) shows. */
export interface CountChartImage {
  readonly kind: "counts";
  /** The page the image came from and its source, printed in a corner. */
  readonly credit: string;
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly axisLabel: string;
  readonly terms: readonly string[];
  /** One count per term, null for a term with none (no bar). */
  readonly values: readonly (number | null)[];
  /**
   * Per term, whether its count is so far: the term is in progress, so its
   * bar is lighter with a dashed outline, as on the page.
   */
  readonly soFar?: readonly boolean[] | undefined;
  /** The axis top and its ticks from 0, labels in the page's language. */
  readonly max: number;
  readonly ticks: readonly { readonly value: number; readonly label: string }[];
  /**
   * The Dots view's axis, zoomed to the counts as on the page; an image
   * saved from that view draws a dot per term on it.
   */
  readonly dots?:
    | {
        readonly min: number;
        readonly max: number;
        readonly ticks: readonly {
          readonly value: number;
          readonly label: string;
        }[];
      }
    | undefined;
}

export type ChartImage = GradeChartImage | GpaChartImage | CountChartImage;

/** Colors read from the page's theme, so the image matches what is shown. */
export interface ChartColors {
  readonly background: string;
  readonly text: string;
  readonly muted: string;
  readonly faint: string;
  readonly grid: string;
  readonly primary: string;
  readonly compare: string;
  readonly histBar: string;
  readonly accent: string;
  readonly font: string;
  readonly serifFont: string;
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

function drawDiamond(
  context: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
): void {
  context.beginPath();
  context.moveTo(cx, cy - radius);
  context.lineTo(cx + radius, cy);
  context.lineTo(cx, cy + radius);
  context.lineTo(cx - radius, cy);
  context.closePath();
  context.fill();
}

function dedupedSubtitle(
  title: string,
  subtitle: string | undefined,
): string | undefined {
  const trimmed = subtitle?.trim();
  if (trimmed === undefined || trimmed === "") {
    return undefined;
  }
  if (title.toLocaleLowerCase().includes(trimmed.toLocaleLowerCase())) {
    return undefined;
  }
  return trimmed;
}

function drawFrame(
  context: CanvasRenderingContext2D,
  credit: string,
  title: string,
  subtitle: string | undefined,
  colors: ChartColors,
  width: number,
  height: number,
): number {
  context.fillStyle = colors.background;
  context.fillRect(0, 0, width, height);

  context.fillStyle = colors.text;
  context.textAlign = "center";
  context.font = `600 18px ${colors.serifFont}`;
  context.fillText(title, width / 2, 36, width - 64);

  const sub = dedupedSubtitle(title, subtitle);
  if (sub !== undefined) {
    context.fillStyle = colors.muted;
    context.font = `13px ${colors.font}`;
    context.fillText(sub, width / 2, 58, width - 64);
  }

  context.fillStyle = colors.faint;
  context.textAlign = "right";
  context.font = `11px ${colors.font}`;
  context.fillText(credit, width - 28, height - 16, width - 56);

  return sub === undefined ? 68 : 84;
}

function drawLegend(
  context: CanvasRenderingContext2D,
  items: readonly {
    readonly legend: string;
    readonly tone: "primary" | "compare";
  }[],
  colors: ChartColors,
  width: number,
  y: number,
  mode: "bars" | "dots" = "bars",
): void {
  if (items.length === 0) {
    return;
  }
  context.font = `13px ${colors.font}`;
  const swatchW = mode === "dots" ? 12 : 18;
  const swatchGap = 8;
  const itemGap = 24;
  const widths = items.map(
    (item) => swatchW + swatchGap + context.measureText(item.legend).width,
  );
  const totalW =
    widths.reduce((sum, w) => sum + w, 0) + itemGap * (items.length - 1);
  let x = Math.max(28, (width - totalW) / 2);
  context.textAlign = "left";
  items.forEach((item, index) => {
    if (mode === "dots") {
      context.fillStyle =
        item.tone === "compare" ? colors.compare : colors.primary;
      const cx = x + swatchW / 2;
      const cy = y - 4;
      if (item.tone === "compare") {
        drawDiamond(context, cx, cy, 5);
      } else {
        context.beginPath();
        context.arc(cx, cy, 4.5, 0, Math.PI * 2);
        context.fill();
      }
    } else if (item.tone === "compare") {
      fillCompareRect(context, x, y - 10, swatchW, 11, colors);
    } else {
      context.fillStyle = items.length === 1 ? colors.histBar : colors.primary;
      context.fillRect(x, y - 10, swatchW, 11);
    }
    context.fillStyle = colors.text;
    context.fillText(item.legend, x + swatchW + swatchGap, y);
    x += (widths[index] ?? 0) + itemGap;
  });
}

/** Horizontal gridlines across the plot, each with its label at the left. */
function drawGridlines(
  context: CanvasRenderingContext2D,
  colors: ChartColors,
  left: number,
  right: number,
  lines: readonly { readonly y: number; readonly label: string }[],
): void {
  context.font = `12px ${colors.font}`;
  context.textAlign = "right";
  for (const { y, label } of lines) {
    context.strokeStyle = colors.grid;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(right, y);
    context.stroke();
    context.fillStyle = colors.muted;
    context.fillText(label, left - 10, y + 4);
  }
}

/** The vertical axis's title, turned to read up the plot's left side. */
function drawAxisLabel(
  context: CanvasRenderingContext2D,
  colors: ChartColors,
  label: string,
  plotTop: number,
  plotHeight: number,
): void {
  context.save();
  context.translate(22, plotTop + plotHeight / 2);
  context.rotate(-Math.PI / 2);
  context.textAlign = "center";
  context.fillStyle = colors.muted;
  context.font = `12px ${colors.font}`;
  context.fillText(label, 0, 0);
  context.restore();
}

function drawGradeChart(
  context: CanvasRenderingContext2D,
  chart: GradeChartImage,
  colors: ChartColors,
  width: number,
  height: number,
): void {
  const top = drawFrame(
    context,
    chart.credit,
    chart.title,
    chart.subtitle,
    colors,
    width,
    height,
  );
  const left = 68;
  const right = width - 32;
  const bottom = height - 86;
  const plotTop = top + 28;
  const plotHeight = bottom - plotTop;

  const maxShare = Math.max(
    0,
    ...chart.series.flatMap((s) => s.bars.map((b) => b.share)),
  );
  const max = axisMax(maxShare);
  const ticks = axisTicks(max);

  drawGridlines(
    context,
    colors,
    left,
    right,
    ticks.map((tick) => ({
      y: bottom - (tick / max) * plotHeight,
      label: formatWholePercent(tick / 100, chart.locale),
    })),
  );

  const grades = chart.series[0]?.bars.map((b) => b.grade) ?? [];
  const groupWidth = (right - left) / Math.max(1, grades.length);
  const barWidth = Math.min(
    groupWidth * 0.48,
    (groupWidth * 0.78) / Math.max(1, chart.series.length),
  );
  const paired = chart.series.length > 1;
  context.textAlign = "center";

  chart.series.forEach((series, seriesIndex) => {
    series.bars.forEach((bar, gradeIndex) => {
      const offset = (seriesIndex - (chart.series.length - 1) / 2) * barWidth;
      const center = left + groupWidth * gradeIndex + groupWidth / 2 + offset;
      const barHeight = ((bar.share * 100) / max) * plotHeight;
      const barX = center - barWidth / 2;
      const barY = bottom - barHeight;
      if (paired && series.tone === "compare") {
        fillCompareRect(context, barX, barY, barWidth, barHeight, colors);
      } else {
        context.fillStyle = paired ? colors.primary : colors.histBar;
        context.fillRect(barX, barY, barWidth, barHeight);
      }
      context.fillStyle =
        paired && series.tone === "compare" ? colors.compare : colors.text;
      context.font = `${paired ? "bold" : "500"} 12px ${colors.font}`;
      context.fillText(bar.percent, center, bottom - barHeight - 16);
      context.fillStyle = colors.muted;
      context.font = `400 10px ${colors.font}`;
      context.fillText(bar.count, center, bottom - barHeight - 4);
    });
  });

  grades.forEach((grade, index) => {
    const center = left + groupWidth * index + groupWidth / 2;
    context.fillStyle = colors.text;
    context.font = `${paired ? "bold" : "500"} 13px ${colors.font}`;
    context.fillText(grade, center, bottom + 22);
  });

  drawLegend(context, chart.series, colors, width, bottom + 54);
}

interface PlotArea {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

function drawPlotFrame(
  context: CanvasRenderingContext2D,
  chart: {
    readonly credit: string;
    readonly title: string;
    readonly subtitle?: string | undefined;
  },
  colors: ChartColors,
  width: number,
  height: number,
  left: number,
  bottomMargin: number,
): PlotArea {
  const top =
    drawFrame(
      context,
      chart.credit,
      chart.title,
      chart.subtitle,
      colors,
      width,
      height,
    ) + 10;
  const right = width - 32;
  const bottom = height - bottomMargin;
  return {
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

function drawGpaChart(
  context: CanvasRenderingContext2D,
  chart: GpaChartImage,
  colors: ChartColors,
  width: number,
  height: number,
  mode: "bars" | "dots",
): void {
  const paired = chart.series.length > 1;
  const {
    left,
    right,
    top: plotTop,
    bottom,
    width: plotWidth,
    height: plotHeight,
  } = drawPlotFrame(
    context,
    chart,
    colors,
    width,
    height,
    64,
    paired ? 96 : 74,
  );

  const axis =
    mode === "dots"
      ? zoomedGpaAxis(
          chart.series.flatMap((s) => s.values.map((v) => v ?? undefined)),
        )
      : gpaAxis();
  const tickLabels = formatAxisTicks(axis.ticks, chart.locale);
  const yOf = (value: number) => {
    const clamped = Math.max(axis.min, Math.min(axis.max, value));
    return bottom - ((clamped - axis.min) / (axis.max - axis.min)) * plotHeight;
  };

  drawGridlines(
    context,
    colors,
    left,
    right,
    axis.ticks.map((tick, index) => ({
      y: yOf(tick),
      label: tickLabels[index] ?? "",
    })),
  );
  drawAxisLabel(context, colors, chart.axisLabel, plotTop, plotHeight);

  const termCount = Math.max(chart.terms.length, 1);
  const slotWidth = plotWidth / termCount;

  if (mode === "bars") {
    const pad = slotWidth * (paired ? 0.14 : 0.18);
    const innerGap = paired ? slotWidth * 0.08 : 0;
    const rawBarW = paired
      ? (slotWidth - 2 * pad - innerGap) / 2
      : slotWidth - 2 * pad;
    const barW = Math.min(paired ? 18 : 26, Math.max(3, rawBarW));

    chart.series.forEach((series, seriesIndex) => {
      series.values.forEach((value, index) => {
        if (value === null) {
          return;
        }
        const center = left + (index + 0.5) * slotWidth;
        const x = paired
          ? seriesIndex === 0
            ? center - innerGap / 2 - barW
            : center + innerGap / 2
          : center - barW / 2;
        const y = yOf(value);
        const h = Math.max(1, bottom - y);
        if (paired && series.tone === "compare") {
          fillCompareRect(context, x, y, barW, h, colors);
        } else {
          context.fillStyle =
            series.tone === "compare" ? colors.compare : colors.primary;
          context.fillRect(x, y, barW, h);
        }
      });
    });
  } else {
    chart.series.forEach((series) => {
      const isCompare = paired && series.tone === "compare";
      const color = isCompare
        ? colors.compare
        : paired
          ? colors.primary
          : colors.accent;

      context.fillStyle = color;
      series.values.forEach((value, index) => {
        if (value === null) {
          return;
        }
        const cx = left + (index + 0.5) * slotWidth;
        const cy = yOf(value);
        if (isCompare) {
          drawDiamond(context, cx, cy, 4.5);
        } else {
          context.beginPath();
          context.arc(cx, cy, 4, 0, Math.PI * 2);
          context.fill();
        }
      });
    });
  }

  // X-axis term ticks, thinned so labels stay readable
  const every = Math.max(1, Math.ceil(chart.terms.length / 10));
  context.fillStyle = colors.muted;
  context.font = `11px ${colors.font}`;
  context.textAlign = "center";
  chart.terms.forEach((term, index) => {
    if (index % every !== 0 && index !== chart.terms.length - 1) {
      return;
    }
    const cx = left + (index + 0.5) * slotWidth;
    context.fillText(term, cx, bottom + 20);
  });

  if (paired) {
    drawLegend(context, chart.series, colors, width, bottom + 50, mode);
  }
}

/**
 * One bar per term on a count axis from 0, or one dot per term on the
 * zoomed axis, as the page's students enrolled chart draws them: terms are
 * discrete, so no line joins them.
 */
function drawCountChart(
  context: CanvasRenderingContext2D,
  chart: CountChartImage,
  colors: ChartColors,
  width: number,
  height: number,
  mode: "bars" | "dots",
): void {
  const {
    left,
    right,
    top: plotTop,
    bottom,
    width: plotWidth,
    height: plotHeight,
  } = drawPlotFrame(context, chart, colors, width, height, 72, 74);
  const dots = mode === "dots" ? chart.dots : undefined;
  const axis = dots ?? { min: 0, max: chart.max, ticks: chart.ticks };
  const yOf = (value: number) =>
    bottom -
    ((Math.max(axis.min, Math.min(value, axis.max)) - axis.min) /
      (axis.max - axis.min)) *
      plotHeight;

  drawGridlines(
    context,
    colors,
    left,
    right,
    axis.ticks.map((tick) => ({ y: yOf(tick.value), label: tick.label })),
  );
  drawAxisLabel(context, colors, chart.axisLabel, plotTop, plotHeight);

  const slotWidth = plotWidth / Math.max(chart.terms.length, 1);
  const barW = Math.min(26, Math.max(3, slotWidth * 0.66));
  chart.values.forEach((value, index) => {
    if (value === null) {
      return;
    }
    const y = yOf(value);
    if (dots !== undefined) {
      // A term in progress is a lighter dot with a dashed ring, as on the page.
      const cx = left + (index + 0.5) * slotWidth;
      context.save();
      context.fillStyle = colors.compare;
      context.beginPath();
      context.arc(cx, y, 4, 0, Math.PI * 2);
      if (chart.soFar?.[index] === true) {
        context.globalAlpha = 0.3;
        context.fill();
        context.globalAlpha = 1;
        context.strokeStyle = colors.compare;
        context.lineWidth = 1.5;
        context.setLineDash([2, 2]);
        context.stroke();
      } else {
        context.fill();
      }
      context.restore();
      return;
    }
    const x = left + (index + 0.5) * slotWidth - barW / 2;
    const h = Math.max(1, bottom - y);
    context.fillStyle = colors.compare;
    if (chart.soFar?.[index] !== true) {
      context.fillRect(x, y, barW, h);
      return;
    }
    context.save();
    context.globalAlpha = 0.3;
    context.fillRect(x, y, barW, h);
    context.globalAlpha = 1;
    context.strokeStyle = colors.compare;
    context.lineWidth = 1.5;
    context.setLineDash([4, 3]);
    context.beginPath();
    context.rect(x + 0.75, y + 0.75, barW - 1.5, h - 1.5);
    context.stroke();
    context.setLineDash([]);
    context.restore();
  });

  context.fillStyle = colors.muted;
  context.font = `11px ${colors.font}`;
  context.textAlign = "left";
  const placed = placeTermLabels(
    chart.terms.map((term, index) => ({
      center: left + (index + 0.5) * slotWidth,
      width: context.measureText(term).width,
    })),
    left,
    right,
  );
  for (const label of placed) {
    context.fillText(chart.terms[label.index] ?? "", label.x, bottom + 20);
  }
}

/** Where a term label goes on the x axis: its term and its left edge. */
export interface PlacedTermLabel {
  readonly index: number;
  readonly x: number;
}

/**
 * Which term labels to draw and where, so none overlaps another or runs
 * past the plot. Each label is centred under its term, nudged inside the
 * plot at the ends. The first and last are always drawn, with labels every
 * so many terms between: the fewest skipped that fit, and a label too near
 * the last is left out.
 */
export function placeTermLabels(
  labels: readonly { readonly center: number; readonly width: number }[],
  left: number,
  right: number,
  gap = 12,
): PlacedTermLabel[] {
  const at = (index: number): PlacedTermLabel & { end: number } => {
    const label = labels[index] ?? { center: left, width: 0 };
    const x = Math.max(
      left,
      Math.min(right - label.width, label.center - label.width / 2),
    );
    return { index, x, end: x + label.width };
  };
  const lastIndex = labels.length - 1;
  if (lastIndex < 1) {
    return lastIndex === 0 ? [{ index: 0, x: at(0).x }] : [];
  }
  const last = at(lastIndex);
  for (let every = 1; every <= lastIndex; every++) {
    const chosen = [at(0)];
    let fits = true;
    for (let index = every; index < lastIndex; index += every) {
      const next = at(index);
      if (next.x < (chosen.at(-1)?.end ?? left) + gap) {
        fits = false;
        break;
      }
      if (next.end + gap <= last.x) {
        chosen.push(next);
      }
    }
    if (fits && last.x >= (chosen.at(-1)?.end ?? left) + gap) {
      return [...chosen, last].map(({ index, x }) => ({ index, x }));
    }
  }
  // Even the first and last alone overlap: the last says more (it may be
  // the term in progress).
  return [{ index: lastIndex, x: last.x }];
}

/**
 * Draws a grade distribution, GPA or count per term chart onto a canvas context of size
 * `width` by `height` with the active theme colors, title, optional subtitle,
 * and a quiet `madgrades.com` credit.
 */
export function drawChart(
  context: CanvasRenderingContext2D,
  chart: ChartImage,
  colors: ChartColors,
  width: number,
  height: number,
  mode: "bars" | "dots" = "bars",
): void {
  if (chart.kind === "gpa") {
    drawGpaChart(context, chart, colors, width, height, mode);
    return;
  }
  if (chart.kind === "counts") {
    drawCountChart(context, chart, colors, width, height, mode);
    return;
  }
  drawGradeChart(context, chart, colors, width, height);
}
