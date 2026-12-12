import { miniGradeChart } from "../../domain/grades/mini-grade-chart.ts";
import type { Grades } from "../../domain/grades/grades.ts";

/**
 * A course's A to F grades as the instructor tiles' mini bar chart, drawn in
 * Preact: the same geometry (domain/grades/mini-grade-chart.ts) and look
 * (ui/mini-grade-chart/mini-grade-chart.css) as ui/mini-grade-chart's
 * markup, faded when it rests on few grades.
 */
export function MiniGradeChart({
  grades,
  label,
}: {
  readonly grades: Grades;
  readonly label: string;
}) {
  const chart = miniGradeChart(grades);
  if (chart === undefined) {
    return null;
  }
  return (
    <svg
      className={`mgc${chart.few ? " is-few" : ""}`}
      viewBox={`0 0 ${String(chart.width)} ${String(chart.height)}`}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <path
        className="mgc-mid"
        d={`M0,${String(chart.midY)}H${String(chart.width)}`}
      />
      <path
        className="mgc-base"
        d={`M0,${String(chart.baselineY)}H${String(chart.width)}`}
      />
      {chart.bars.map((bar) => (
        <g key={bar.grade}>
          {bar.bar === undefined ? null : (
            <rect
              x={bar.bar.x}
              y={bar.bar.y}
              width={chart.barWidth}
              height={bar.bar.height}
              rx={2}
              className={`mgc-bar${bar.top ? " top" : ""}`}
            />
          )}
          <text
            x={bar.labelX}
            y={chart.labelY}
            className={`mgc-grade${bar.top ? " top" : ""}`}
          >
            {bar.grade}
          </text>
        </g>
      ))}
    </svg>
  );
}
