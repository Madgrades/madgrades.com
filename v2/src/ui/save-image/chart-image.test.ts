import { vi } from "vitest";
import { drawChart, type ChartColors, type ChartImage } from "./chart-image.ts";

interface StrokeCall {
  readonly strokeStyle: string;
  readonly globalAlpha: number;
  readonly lineWidth: number;
}

function fakeContext() {
  const strokes: StrokeCall[] = [];
  let clips = 0;
  const stateStack: {
    strokeStyle: string;
    fillStyle: string;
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
    save() {
      stateStack.push({
        strokeStyle: this.strokeStyle,
        fillStyle: this.fillStyle,
        globalAlpha: this.globalAlpha,
        lineWidth: this.lineWidth,
      });
    },
    restore() {
      const prev = stateStack.pop();
      if (prev !== undefined) {
        this.strokeStyle = prev.strokeStyle;
        this.fillStyle = prev.fillStyle;
        this.globalAlpha = prev.globalAlpha;
        this.lineWidth = prev.lineWidth;
      }
    },
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip() {
      clips += 1;
    },
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke() {
      strokes.push({
        strokeStyle: this.strokeStyle,
        globalAlpha: this.globalAlpha,
        lineWidth: this.lineWidth,
      });
    },
    fillRect: vi.fn(),
    fillText: vi.fn(),
  };

  return {
    context: ctx as unknown as CanvasRenderingContext2D,
    strokes,
    getClips: () => clips,
  };
}

const colors: ChartColors = {
  background: "#f7f5f0",
  text: "#1f1c17",
  muted: "#645d52",
  grid: "#e6e1d6",
  primary: "#a39a8b",
  compare: "#c5050c",
  font: "sans-serif",
};

const sampleBars = [
  { grade: "A", share: 0.4, percent: "40.0%", count: "40" },
  { grade: "B", share: 0.6, percent: "60.0%", count: "60" },
];

describe("drawChart", () => {
  it("keeps primary bars and legend solid without stripe clipping", () => {
    const fake = fakeContext();
    const chart: ChartImage = {
      title: "Cumulative",
      series: [{ legend: "Cumulative", tone: "primary", bars: sampleBars }],
    };

    drawChart(fake.context, chart, colors, 900, 520);

    expect(fake.getClips()).toBe(0);
    const stripeStrokes = fake.strokes.filter(
      (s) => s.strokeStyle === colors.background,
    );
    expect(stripeStrokes).toHaveLength(0);
  });

  it("draws clipped diagonal stripes on compare bars and the compare legend swatch", () => {
    const fake = fakeContext();
    const chart: ChartImage = {
      title: "Comparison",
      series: [
        { legend: "Cumulative", tone: "primary", bars: sampleBars },
        { legend: "Fall 2024", tone: "compare", bars: sampleBars },
      ],
    };

    drawChart(fake.context, chart, colors, 900, 520);

    // 2 compare bars + 1 compare legend swatch = 3 clipped stripe regions.
    expect(fake.getClips()).toBe(3);
    const stripeStrokes = fake.strokes.filter(
      (s) => s.strokeStyle === colors.background && s.globalAlpha < 1,
    );
    expect(stripeStrokes.length).toBeGreaterThan(6);
    // Context alpha is restored after drawing stripes.
    expect(fake.context.globalAlpha).toBe(1);
  });
});
