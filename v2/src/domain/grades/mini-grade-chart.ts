import { mostCommonGrade } from "../course/course-cues.ts";
import { gradedTotal, sharesOf, type GpaGrade, type Grades } from "./grades.ts";

// A mini bar chart of a course's or instructor's A to F grades: the
// instructor tiles' and the prerequisites cards'. Every one shares the same
// 0 to 100% vertical scale, with a dashed guide at 50%, so cards compare
// honestly side by side.
const width = 182;
const height = 80;
const plotTop = 4;
const plotHeight = 60;
const baselineY = plotTop + plotHeight;
const slot = width / 7;
const barWidth = 18;

/** Fewer A to F grades than this are too few to read a shape from. */
export const fewGrades = 30;

/** One grade's bar and label, in view box units to one decimal. */
export interface MiniGradeBar {
  readonly grade: GpaGrade;
  /**
   * Whether it's the most common grade, highlighted. Never on a chart of
   * few grades, where the peak is too uncertain to point at.
   */
  readonly top: boolean;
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
  readonly top: GpaGrade;
  /** The top grade's share, 0 to 1. */
  readonly topShare: number;
  /** A to F grades in all. */
  readonly total: number;
  /** Whether `total` is under `fewGrades`. */
  readonly few: boolean;
}

const round = (value: number) => Math.round(value * 10) / 10;

/** The mini chart of `grades`, or undefined when there are none. */
export function miniGradeChart(grades: Grades): MiniGradeChart | undefined {
  const top = mostCommonGrade(grades);
  if (grades.kind === "none" || top === undefined) {
    return undefined;
  }
  const total = gradedTotal(grades.counts);
  if (total === 0) {
    return undefined;
  }
  const shares = sharesOf(grades.counts);
  const few = total < fewGrades;
  return {
    width,
    height,
    barWidth,
    midY: plotTop + plotHeight / 2,
    baselineY,
    labelY: 77,
    top,
    topShare: shares.find((share) => share.grade === top)?.share ?? 0,
    total,
    few,
    bars: shares.map((share, index) => {
      // A grade given at all keeps a sliver, so it reads as given.
      const h = share.count === 0 ? 0 : Math.max(1.5, share.share * plotHeight);
      return {
        grade: share.grade,
        top: !few && share.grade === top,
        bar:
          h === 0
            ? undefined
            : {
                x: round(index * slot + (slot - barWidth) / 2),
                y: round(baselineY - h),
                height: round(h),
              },
        labelX: round(index * slot + slot / 2),
      };
    }),
  };
}
