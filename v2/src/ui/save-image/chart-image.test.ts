import { describe, expect, it, vi } from "vitest";
import {
  drawChart,
  type ChartColors,
  type GpaChartImage,
  type GradeChartImage,
} from "./chart-image.ts";

const colors: ChartColors = {
  background: "#f7f5f0",
  text: "#1f1c17",
  muted: "#645d52",
  faint: "#958d80",
  grid: "#e6e1d6",
  primary: "#a39a8b",
  compare: "#c5050c",
  histBar: "#c95f5e",
  histBarPeak: "#c5050c",
  histPeakEdge: "#6e0408",
  histLabelPeak: "#b00a10",
  accent: "#c5050c",
  font: "sans-serif",
  serifFont: "serif",
};

interface StrokeCall {
  readonly strokeStyle: string;
  readonly globalAlpha: number;
  readonly lineWidth: number;
}

function mockContext() {
  const texts: string[] = [];
  const rects: number[][] = [];
  const rectFills: string[] = [];
  const arcs: number[][] = [];
  const strokes: StrokeCall[] = [];
  const lineDashes: number[][] = [];
  let clips = 0;
  let closedPaths = 0;
  const stateStack: {
    fillStyle: string;
    strokeStyle: string;
    globalAlpha: number;
    lineWidth: number;
  }[] = [];

  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    globalAlpha: 1,
    lineWidth: 1,
    font: "",
    textAlign: "left" as CanvasTextAlign,
    fillRect: vi.fn(function (
      this: { fillStyle: string },
      x: number,
      y: number,
      w: number,
      h: number,
    ) {
      rects.push([x, y, w, h]);
      rectFills.push(this.fillStyle);
    }),
    fillText: vi.fn((text: string) => {
      texts.push(text);
    }),
    measureText: vi.fn((text: string) => ({ width: text.length * 7 })),
    beginPath: vi.fn(),
    closePath: vi.fn(() => {
      closedPaths += 1;
    }),
    rect: vi.fn(),
    clip: vi.fn(() => {
      clips += 1;
    }),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    setLineDash: vi.fn((segments: number[]) => {
      lineDashes.push(segments);
    }),
    stroke: vi.fn(function (this: {
      strokeStyle: string;
      globalAlpha: number;
      lineWidth: number;
    }) {
      strokes.push({
        strokeStyle: this.strokeStyle,
        globalAlpha: this.globalAlpha,
        lineWidth: this.lineWidth,
      });
    }),
    arc: vi.fn((x: number, y: number, r: number) => {
      arcs.push([x, y, r]);
    }),
    fill: vi.fn(),
    save: vi.fn(function (this: {
      fillStyle: string;
      strokeStyle: string;
      globalAlpha: number;
      lineWidth: number;
    }) {
      stateStack.push({
        fillStyle: this.fillStyle,
        strokeStyle: this.strokeStyle,
        globalAlpha: this.globalAlpha,
        lineWidth: this.lineWidth,
      });
    }),
    restore: vi.fn(function (this: {
      fillStyle: string;
      strokeStyle: string;
      globalAlpha: number;
      lineWidth: number;
    }) {
      const prev = stateStack.pop();
      if (prev !== undefined) {
        this.fillStyle = prev.fillStyle;
        this.strokeStyle = prev.strokeStyle;
        this.globalAlpha = prev.globalAlpha;
        this.lineWidth = prev.lineWidth;
      }
    }),
    translate: vi.fn(),
    rotate: vi.fn(),
  };
  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    texts,
    rects,
    rectFills,
    arcs,
    strokes,
    lineDashes,
    getClips: () => clips,
    getClosedPaths: () => closedPaths,
  };
}

describe("drawChart", () => {
  it("draws a grade chart with title, subtitle, and madgrades.com credit", () => {
    const { ctx, texts, rects, rectFills, getClips } = mockContext();
    const chart: GradeChartImage = {
      kind: "grades",
      title: "Introduction to Algorithms: Cumulative",
      subtitle: "Fall 2020 to Spring 2026",
      series: [
        {
          legend: "Cumulative (3.40 GPA)",
          tone: "primary",
          bars: [
            { grade: "A", share: 0.45, percent: "45%", count: "450" },
            { grade: "AB", share: 0.25, percent: "25%", count: "250" },
            { grade: "B", share: 0.3, percent: "30%", count: "300" },
          ],
        },
      ],
    };

    drawChart(ctx, chart, colors, 900, 520);
    expect(texts).toContain("Introduction to Algorithms: Cumulative");
    expect(texts).toContain("Fall 2020 to Spring 2026");
    expect(texts).toContain("madgrades.com");
    expect(texts).toContain("45%");
    expect(rects.length).toBeGreaterThanOrEqual(4);
    expect(rectFills).toContain(colors.histBar);
    expect(rectFills).toContain(colors.histBarPeak);
    expect(rectFills).toContain(colors.histPeakEdge);
    expect(rectFills).not.toContain(colors.primary);
    expect(getClips()).toBe(0);
  });

  it("omits redundant subtitle when title already contains it", () => {
    const { ctx, texts } = mockContext();
    const chart: GradeChartImage = {
      kind: "grades",
      title: "Cumulative vs. BOYUAN ZOU (Spring 2025)",
      subtitle: "Spring 2025",
      series: [
        {
          legend: "Cumulative (3.40 GPA)",
          tone: "primary",
          bars: [{ grade: "A", share: 0.5, percent: "50%", count: "50" }],
        },
      ],
    };

    drawChart(ctx, chart, colors, 900, 520);
    expect(texts).toContain("Cumulative vs. BOYUAN ZOU (Spring 2025)");
    expect(texts).not.toContain("Spring 2025");
  });

  it("draws clipped diagonal stripes on compare bars and legend swatch in paired grade charts", () => {
    const mock = mockContext();
    const bars = [
      { grade: "A", share: 0.4, percent: "40.0%", count: "40" },
      { grade: "B", share: 0.6, percent: "60.0%", count: "60" },
    ];
    const chart: GradeChartImage = {
      kind: "grades",
      title: "Comparison",
      series: [
        { legend: "Cumulative", tone: "primary", bars },
        { legend: "Fall 2024", tone: "compare", bars },
      ],
    };

    drawChart(mock.ctx, chart, colors, 900, 520);

    // 2 compare bars + 1 compare legend swatch = 3 clipped stripe regions.
    expect(mock.getClips()).toBe(3);
    const stripeStrokes = mock.strokes.filter(
      (s) => s.strokeStyle === colors.background && s.globalAlpha < 1,
    );
    expect(stripeStrokes.length).toBeGreaterThan(6);
    expect(mock.ctx.globalAlpha).toBe(1);
  });

  it("draws a GPA chart in bars mode and dots mode with gaps preserved", () => {
    const chart: GpaChartImage = {
      kind: "gpa",
      title: "GPA by term",
      subtitle: "Fall 2023 to Fall 2024",
      axisLabel: "GPA",
      terms: ["Fall 2023", "Spring 2024", "Fall 2024"],
      series: [
        {
          legend: "Course cumulative",
          tone: "primary",
          values: [3.2, null, 3.5],
        },
      ],
    };

    const bars = mockContext();
    drawChart(bars.ctx, chart, colors, 900, 520, "bars");
    expect(bars.texts).toContain("GPA by term");
    expect(bars.texts).toContain("madgrades.com");
    expect(bars.texts).toContain("GPA");
    // Background fill + 2 non-null bars
    expect(bars.rects).toHaveLength(3);
    expect(bars.arcs).toHaveLength(0);
    expect(bars.getClips()).toBe(0);

    const dots = mockContext();
    drawChart(dots.ctx, chart, colors, 900, 520, "dots");
    expect(dots.texts).toContain("GPA by term");
    expect(dots.texts).toContain("madgrades.com");
    // 2 non-null dots
    expect(dots.arcs).toHaveLength(2);
    expect(dots.lineDashes).toHaveLength(0);
  });

  it("adds stripes in paired GPA bars mode and diamonds plus dashed hairline in dots mode", () => {
    const chart: GpaChartImage = {
      kind: "gpa",
      title: "GPA comparison",
      axisLabel: "GPA",
      terms: ["Fall 2023", "Spring 2024"],
      series: [
        { legend: "Cumulative", tone: "primary", values: [3.1, 3.2] },
        { legend: "Instructor", tone: "compare", values: [3.4, 3.5] },
      ],
    };

    const bars = mockContext();
    drawChart(bars.ctx, chart, colors, 900, 520, "bars");
    // 2 compare bars + 1 compare legend swatch = 3 clipped stripe regions.
    expect(bars.getClips()).toBe(3);

    const dots = mockContext();
    drawChart(dots.ctx, chart, colors, 900, 520, "dots");
    expect(dots.lineDashes).toContainEqual([5, 4]);
    // 2 primary dots + 1 primary legend circle = 3 circles.
    expect(dots.arcs).toHaveLength(3);
    // 2 compare diamonds + 1 compare legend diamond = 3 closed diamond paths.
    expect(dots.getClosedPaths()).toBe(3);
  });
});
