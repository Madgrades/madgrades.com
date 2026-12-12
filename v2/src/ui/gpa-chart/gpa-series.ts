import type { AlignedGpa } from "../../domain/course/compare-gpa.ts";
import { gradedTotal } from "../../domain/grades/grades.ts";

/** One line on the GPA chart: a course, or the second compared one. */
export interface GpaSeries {
  readonly name: string;
  readonly tone: "primary" | "compare";
  /** One value per term, undefined where there were no grades. */
  readonly values: readonly (number | undefined)[];
  /** The A to F grades behind each value, parallel to `values`. */
  readonly graded: readonly (number | undefined)[];
}

/** The `index`-th series of an aligned set, with its GPAs and their counts. */
export function gpaSeries(
  name: string,
  tone: GpaSeries["tone"],
  aligned: AlignedGpa,
  index: number,
): GpaSeries {
  return {
    name,
    tone,
    values: aligned.values[index] ?? [],
    graded: (aligned.counts[index] ?? []).map((counts) =>
      counts === undefined ? undefined : gradedTotal(counts),
    ),
  };
}
