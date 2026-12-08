import { drawChart, type ChartColors, type ChartImage } from "./chart-image.ts";

/**
 * Saves the chart described by `button`'s data as a PNG, drawn on a canvas
 * with the page's theme colors. Loaded only when the button is clicked.
 */
export async function saveChart(button: HTMLButtonElement): Promise<void> {
  const chart = JSON.parse(button.dataset.chart ?? "{}") as ChartImage;
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  const colors: ChartColors = {
    background: read("--color-bg"),
    text: read("--color-text"),
    muted: read("--color-text-muted"),
    grid: read("--color-chart-grid"),
    primary: read("--color-chart-bar"),
    compare: read("--color-chart-bar-compare"),
    font: read("--font-sans"),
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
  drawChart(context, chart, colors, width, height);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png");
  });
  if (blob === null) {
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `madgrades-${new Date().toISOString()}.png`;
  link.click();
  URL.revokeObjectURL(link.href);
}
