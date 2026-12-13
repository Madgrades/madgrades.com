import type { Grades } from "../../domain/grades/grades.ts";
import { sparkShape } from "../../ui/primitives/grade-spark/grade-spark-shape.ts";

/**
 * A course's A to F grades as the subject page cards' grade spark
 * (ui/grade-spark), in Preact: 7 bars at its default 60 by 28, faded under
 * fewGradesBelow grades, with the shares in its label.
 */
export function GradeSpark({
  grades,
  label,
}: {
  readonly grades: Grades;
  readonly label: string;
}) {
  const shape = sparkShape(grades);
  if (shape === undefined) {
    return null;
  }
  return (
    <svg
      className={shape.few ? "grade-spark few" : "grade-spark"}
      width={shape.width}
      height={shape.height}
      viewBox={`0 0 ${String(shape.width)} ${String(shape.height)}`}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <line
        className="grade-spark-base"
        x1="0"
        x2={shape.width}
        y1={shape.height - 0.5}
        y2={shape.height - 0.5}
      />
      {shape.bars.map((bar) => (
        <rect
          key={bar.grade}
          x={bar.x}
          y={bar.y}
          width={shape.barWidth}
          height={bar.h}
          rx={1}
        />
      ))}
    </svg>
  );
}
