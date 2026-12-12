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
): Markup {
  const marks = chart.bars.map((bar) => {
    // Under `fewGradesBelow` grades no grade is singled out (#724).
    const top = bar.top && !chart.few ? " top" : "";
    const rect =
      bar.bar === undefined
        ? undefined
        : markup`<rect x="${String(bar.bar.x)}" y="${String(bar.bar.y)}" width="${String(chart.barWidth)}" height="${String(bar.bar.height)}" rx="2" class="gc-bar${top}"/>`;
    return markup`${rect}<text x="${String(bar.labelX)}" y="${String(chart.labelY)}" class="gc-grade${top}">${bar.grade}</text>`;
  });
  return markup`<svg class="gc${chart.few ? " is-few" : ""}" viewBox="0 0 ${String(chart.width)} ${String(chart.height)}" role="img" aria-label="${label}"><title>${label}</title><path class="gc-mid" d="M0,${String(chart.midY)}H${String(chart.width)}"/><path class="gc-base" d="M0,${String(chart.baselineY)}H${String(chart.width)}"/>${marks}</svg>`;
}
