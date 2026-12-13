import {
  fewGradesBelow,
  gpaGrades,
  gradedTotal,
  type GpaGrade,
  type Grades,
} from "../../../domain/grades/grades.ts";

/** A grade spark's drawing: 7 tiny bars, A to F, 60 by 28 by default. */
export interface SparkShape {
  readonly width: number;
  readonly height: number;
  readonly barWidth: number;
  readonly bars: readonly {
    readonly grade: GpaGrade;
    readonly x: number;
    readonly y: number;
    readonly h: number;
  }[];
  /** How many A to F grades it rests on. */
  readonly total: number;
  /** Under `fewGradesBelow` grades: faded. */
  readonly few: boolean;
}

/**
 * Each bar as tall as its share against the biggest, all drawn alike: the
 * most common grade is never singled out, since it reads as the typical
 * grade and conflicts with the average; undefined with no
 * grades, so nothing is drawn rather than empty bars.
 */
export function sparkShape(
  grades: Grades,
  size: { readonly width: number; readonly height: number } = {
    width: 60,
    height: 28,
  },
): SparkShape | undefined {
  const { width, height } = size;
  const slot = width / gpaGrades.length;
  const barWidth = 6;
  if (grades.kind === "none") {
    return undefined;
  }
  const peak = Math.max(...gpaGrades.map((grade) => grades.counts[grade]));
  if (peak === 0) {
    return undefined;
  }
  const total = gradedTotal(grades.counts);
  return {
    width,
    height,
    barWidth,
    total,
    few: total < fewGradesBelow,
    bars: gpaGrades.map((grade, index) => {
      const count = grades.counts[grade];
      // A grade given at all keeps a sliver, so it reads as given.
      const h = count === 0 ? 0 : Math.max(1, (count / peak) * (height - 2));
      return {
        grade,
        x: index * slot + (slot - barWidth) / 2,
        y: height - 1 - h,
        h,
      };
    }),
  };
}
