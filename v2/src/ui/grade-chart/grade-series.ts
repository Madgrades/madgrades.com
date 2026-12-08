import type { Grades } from "../../domain/grades/grades.ts";

/** One distribution on a grade chart: a course, or the second compared one. */
export interface GradeSeries {
  readonly name: string;
  readonly tone: "primary" | "compare";
  readonly grades: Grades;
}
