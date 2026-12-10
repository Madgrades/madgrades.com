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
  accent: "#c5050c",
  font: "sans-serif",
  serifFont: "serif",
};

function mockContext() {
  const texts: string[] = [];
  const rects: number[][] = [];
  const arcs: number[][] = [];
  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    textAlign: "left" as CanvasTextAlign,
    fillRect: vi.fn((x: number, y: number, w: number, h: number) => {
      rects.push([x, y, w, h]);
    }),
    fillText: vi.fn((text: string) => {
      texts.push(text);
    }),
    measureText: vi.fn((text: string) => ({ width: text.length * 7 })),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn((x: number, y: number, r: number) => {
      arcs.push([x, y, r]);
    }),
    fill: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
  };
  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    texts,
    rects,
    arcs,
  };
}

describe("drawChart", () => {
  it("draws a grade chart with title, subtitle, and madgrades.com credit", () => {
    const { ctx, texts, rects } = mockContext();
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

    const dots = mockContext();
    drawChart(dots.ctx, chart, colors, 900, 520, "dots");
    expect(dots.texts).toContain("GPA by term");
    expect(dots.texts).toContain("madgrades.com");
    // 2 non-null dots
    expect(dots.arcs).toHaveLength(2);
  });
});
