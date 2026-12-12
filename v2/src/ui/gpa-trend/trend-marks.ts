import { isPandemicTerm, type GpaLine } from "../../domain/course/gpa-trend.ts";
import { coordinate } from "../chart-geometry/chart-geometry.ts";

/** The trend line and pandemic band in one layer's viewBox units. */
export interface TrendMarks {
  readonly line: {
    readonly x1: string;
    readonly y1: string;
    readonly x2: string;
    readonly y2: string;
  };
  readonly band:
    | { readonly x: string; readonly width: string; readonly end: string }
    | undefined;
}

/** How the GPA chart places a term column and a GPA. */
export interface ChartFrame {
  readonly width: number;
  readonly termCodes: readonly number[];
  /** A term column's centre as a share of the width. */
  readonly centerOf: (index: number) => number;
  readonly slotStep: number;
  readonly yOf: (gpa: number) => number;
}

/**
 * Places a line from the first term's column to the last's. Columns are
 * evenly spaced whatever the gap between terms, so the line is drawn
 * straight between its two ends rather than through every column. Undefined
 * when either end's term isn't on the chart.
 */
export function trendMarks(
  line: GpaLine,
  frame: ChartFrame,
): TrendMarks | undefined {
  const first = frame.termCodes.indexOf(line.first.code);
  const last = frame.termCodes.indexOf(line.last.code);
  if (first === -1 || last === -1) {
    return undefined;
  }
  const pandemic = frame.termCodes.flatMap((code, index) =>
    isPandemicTerm(code) ? [index] : [],
  );
  const bandStart = pandemic[0];
  const bandEnd = pandemic.at(-1);
  return {
    line: {
      x1: coordinate(frame.centerOf(first) * frame.width),
      y1: coordinate(frame.yOf(line.start)),
      x2: coordinate(frame.centerOf(last) * frame.width),
      y2: coordinate(frame.yOf(line.end)),
    },
    band:
      bandStart === undefined || bandEnd === undefined
        ? undefined
        : {
            x: coordinate(bandStart * frame.slotStep * frame.width),
            width: coordinate(
              (bandEnd - bandStart + 1) * frame.slotStep * frame.width,
            ),
            end: coordinate((bandEnd + 1) * frame.slotStep * frame.width),
          },
  };
}
