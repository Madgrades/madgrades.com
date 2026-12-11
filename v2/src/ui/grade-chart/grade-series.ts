import type { Grades } from "../../domain/grades/grades.ts";
import type { NonLetterGrades } from "../../domain/grades/non-letter-grades.ts";

/** One distribution on a grade chart: a course, or the second compared one. */
export interface GradeSeries {
  readonly name: string;
  readonly tone: "primary" | "compare";
  readonly grades: Grades;
  readonly nonLetter?: NonLetterGrades | undefined;
  /** In-page anchor of this series' GPA calculation, for the legend's †. */
  readonly sourcesHref?: string | undefined;
}
