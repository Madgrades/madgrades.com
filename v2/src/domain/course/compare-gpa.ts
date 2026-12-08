import { gpaOf } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";
import type { GpaPoint } from "./course-view.ts";

/** Two courses' GPA over time on one shared list of terms. */
export interface AlignedGpa {
  readonly terms: readonly Term[];
  /** One list per course, one value per term; undefined where it had no grades. */
  readonly values: readonly (readonly (number | undefined)[])[];
}

/**
 * Puts several GPA series on the union of their terms, oldest first, so a
 * comparison draws both lines against one axis. A term one course wasn't
 * graded in is a gap for that course, never a 0.
 */
export function alignGpa(series: readonly (readonly GpaPoint[])[]): AlignedGpa {
  const terms = new Map<number, Term>();
  for (const points of series) {
    for (const point of points) {
      terms.set(point.term.code, point.term);
    }
  }
  const ordered = [...terms.values()].sort((a, b) => a.code - b.code);
  const values = series.map((points) => {
    const byCode = new Map(points.map((p) => [p.term.code, p]));
    return ordered.map((term) => {
      const point = byCode.get(term.code);
      return point?.kind === "graded" ? gpaOf(point.counts) : undefined;
    });
  });
  return { terms: ordered, values };
}
