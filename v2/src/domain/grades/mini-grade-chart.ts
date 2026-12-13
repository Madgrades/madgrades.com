import {
  fewGradesBelow,
  gpaGrades,
  gradedTotal,
  sharesOf,
  type GpaGrade,
  type GradeShare,
  type Grades,
} from "./grades.ts";

// A mini bar chart of A to F grades, for the prerequisites cards and the
// course page's instructor tiles. Every one shares the same
// 0 to 100% vertical scale, with a dashed guide at 50%, so cards compare
// honestly side by side. Every bar is drawn alike: the most common grade is
// never singled out, since it reads as the typical grade and conflicts with
// the average.
const width = 182;
const height = 80;
const plotTop = 4;
const plotHeight = 60;
const baselineY = plotTop + plotHeight;
const slot = width / 7;
const barWidth = 18;

/** One grade's bar and label, in view box units to one decimal. */
export interface MiniGradeBar {
  readonly grade: GpaGrade;
  /** The bar, absent for a grade never given. */
  readonly bar:
    | { readonly x: number; readonly y: number; readonly height: number }
    | undefined;
  readonly labelX: number;
}

/** A mini chart's drawing, from `miniGradeChart`. */
export interface MiniGradeChart {
  readonly width: number;
  readonly height: number;
  readonly barWidth: number;
  /** The 50% guide and the baseline. */
  readonly midY: number;
  readonly baselineY: number;
  readonly labelY: number;
  readonly bars: readonly MiniGradeBar[];
  /** Each grade's share, A to F, for the chart's label. */
  readonly shares: readonly GradeShare[];
  /** A to F grades in all. */
  readonly total: number;
  /** Whether `total` is under `fewGradesBelow`. */
  readonly few: boolean;
}

const round = (value: number) => Math.round(value * 10) / 10;

/** What every mini chart draws alike: its box, guide, baseline and labels. */
export interface MiniGradeAxis {
  readonly width: number;
  readonly height: number;
  readonly midY: number;
  readonly baselineY: number;
  readonly labelY: number;
  readonly labels: readonly { readonly grade: GpaGrade; readonly x: number }[];
}

export const miniGradeAxis: MiniGradeAxis = {
  width,
  height,
  midY: plotTop + plotHeight / 2,
  baselineY,
  labelY: 77,
  labels: gpaGrades.map((grade, index) => ({
    grade,
    x: round(index * slot + slot / 2),
  })),
};

/** The mini chart of `grades`, or undefined when there are none. */
export function miniGradeChart(grades: Grades): MiniGradeChart | undefined {
  if (grades.kind === "none") {
    return undefined;
  }
  const total = gradedTotal(grades.counts);
  if (total === 0) {
    return undefined;
  }
  const shares = sharesOf(grades.counts);
  const few = total < fewGradesBelow;
  return {
    width,
    height,
    barWidth,
    midY: miniGradeAxis.midY,
    baselineY,
    labelY: miniGradeAxis.labelY,
    shares,
    total,
    few,
    bars: shares.map((share, index) => {
      // A grade given at all keeps a sliver, so it reads as given.
      const h = share.count === 0 ? 0 : Math.max(1.5, share.share * plotHeight);
      return {
        grade: share.grade,
        bar:
          h === 0
            ? undefined
            : {
                x: round(index * slot + (slot - barWidth) / 2),
                y: round(baselineY - h),
                height: round(h),
              },
        labelX: miniGradeAxis.labels[index]?.x ?? 0,
      };
    }),
  };
}
