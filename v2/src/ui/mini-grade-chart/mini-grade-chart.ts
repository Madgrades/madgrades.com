import type { MiniGradeChart } from "../../domain/grades/mini-grade-chart.ts";
import { markup, type Markup } from "../markup/markup.ts";

/**
 * A mini grade chart as SVG markup (ui/markup), for lists built as one
 * string such as the instructor tiles. The prerequisites checklist draws the
 * same chart in Preact (islands/prerequisite-checklist/mini-grade-chart.tsx);
 * both take their geometry from domain/grades/mini-grade-chart.ts and their
 * look from mini-grade-chart.css.
 */
export function miniGradeChartMarkup(
  chart: MiniGradeChart,
  label: string,
  className = "",
): Markup {
  const marks = chart.bars.map((bar) => {
    const top = bar.top ? " top" : "";
    const rect =
      bar.bar === undefined
        ? undefined
        : markup`<rect x="${String(bar.bar.x)}" y="${String(bar.bar.y)}" width="${String(chart.barWidth)}" height="${String(bar.bar.height)}" rx="2" class="mgc-bar${top}"/>`;
    return markup`${rect}<text x="${String(bar.labelX)}" y="${String(chart.labelY)}" class="mgc-grade${top}">${bar.grade}</text>`;
  });
  return markup`<svg class="mgc${chart.few ? " is-few" : ""}${className === "" ? "" : ` ${className}`}" viewBox="0 0 ${String(chart.width)} ${String(chart.height)}" role="img" aria-label="${label}"><title>${label}</title><path class="mgc-mid" d="M0,${String(chart.midY)}H${String(chart.width)}"/><path class="mgc-base" d="M0,${String(chart.baselineY)}H${String(chart.width)}"/>${marks}</svg>`;
}
