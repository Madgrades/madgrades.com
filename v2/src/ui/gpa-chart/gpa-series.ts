/** One line on the GPA chart: a course, or the second compared one. */
export interface GpaSeries {
  readonly name: string;
  readonly tone: "primary" | "compare";
  /** One value per term, undefined where there were no grades. */
  readonly values: readonly (number | undefined)[];
}
