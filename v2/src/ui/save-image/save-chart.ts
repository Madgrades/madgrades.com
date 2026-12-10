import { buildDownloadStem } from "../chart-card/download-filename.ts";
import { drawChart, type ChartColors, type ChartImage } from "./chart-image.ts";

/**
 * Saves the chart described by `button`'s data as a 2x PNG drawn on an
 * offscreen canvas with the page's active light/dark theme colors. Loaded
 * only when the button is clicked.
 */
export async function saveChart(button: HTMLButtonElement): Promise<void> {
  const chart = JSON.parse(button.dataset.chart ?? "{}") as ChartImage;
  const card = button.closest<HTMLElement>(".chart-card");
  const mode = card?.dataset.view === "dots" ? "dots" : "bars";
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  const colors: ChartColors = {
    background: read("--color-bg"),
    text: read("--color-text"),
    muted: read("--color-text-muted"),
    faint: read("--color-text-faint") || read("--color-text-muted"),
    grid: read("--color-chart-grid"),
    primary: read("--color-chart-bar"),
    compare: read("--color-chart-bar-compare"),
    histBar: read("--color-chart-hist-bar") || read("--color-chart-bar"),
    histBarPeak: read("--color-chart-hist-bar-peak") || read("--color-accent"),
    histPeakEdge: read("--color-chart-hist-peak-edge") || read("--color-text"),
    histLabelPeak:
      read("--color-chart-hist-label-peak") ||
      read("--color-chart-bar-compare"),
    accent: read("--color-accent"),
    font: read("--font-sans"),
    serifFont: read("--font-serif") || read("--font-sans"),
  };
  const width = 900;
  const height = 520;
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  if (context === null) {
    return;
  }
  context.scale(scale, scale);
  await document.fonts.ready;
  drawChart(context, chart, colors, width, height, mode);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png");
  });
  if (blob === null) {
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const rawFilename = button.dataset.filename;
  const stem =
    rawFilename !== undefined && rawFilename !== ""
      ? rawFilename
      : buildDownloadStem([chart.title], "madgrades-chart");
  link.download = `${stem}.png`;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
