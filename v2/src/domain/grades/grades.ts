/** The letter grades that count toward a GPA, in the order charts show them. */
export const gpaGrades = ["A", "AB", "B", "BC", "C", "D", "F"] as const;

export type GpaGrade = (typeof gpaGrades)[number];

/** How many students got each GPA grade. */
export type GradeCounts = Readonly<Record<GpaGrade, number>>;

/**
 * The grades given in something: none at all (a summer, the current term,
 * a term before the registrar's reports), or some A to F grades. A term
 * without grades is never a distribution of zeros.
 */
export type Grades =
  | { readonly kind: "none" }
  | { readonly kind: "graded"; readonly counts: GradeCounts };

const points: Readonly<Record<GpaGrade, number>> = {
  A: 4,
  AB: 3.5,
  B: 3,
  BC: 2.5,
  C: 2,
  D: 1,
  F: 0,
};

export const noGrades: Grades = { kind: "none" };

/** Grades from counts; all zeros means no grades were given. */
export function gradesFromCounts(counts: GradeCounts): Grades {
  return gradedTotal(counts) > 0 ? { kind: "graded", counts } : noGrades;
}

/**
 * Below this many A to F grades a GPA's standard error is about 0.15 or
 * more, so charts mark it as resting on few grades (docs/DESIGN.md,
 * "Charts and statistics", rule 4).
 */
export const fewGradesBelow = 30;

/** How many A to F grades the counts hold. */
export function gradedTotal(counts: GradeCounts): number {
  return gpaGrades.reduce((sum, grade) => sum + counts[grade], 0);
}

/** The average of the A to F grades on the 4-point scale. */
export function gpaOf(counts: GradeCounts): number {
  const total = gradedTotal(counts);
  const sum = gpaGrades.reduce((acc, g) => acc + points[g] * counts[g], 0);
  return sum / total;
}

/** One bar of a distribution: the grade, its count and its share. */
export interface GradeShare {
  readonly grade: GpaGrade;
  readonly count: number;
  readonly share: number;
}

/** Each grade's count and share of the A to F grades, in chart order. */
export function sharesOf(counts: GradeCounts): readonly GradeShare[] {
  const total = gradedTotal(counts);
  return gpaGrades.map((grade) => ({
    grade,
    count: counts[grade],
    share: counts[grade] / total,
  }));
}

/** The grades of several things together, such as an instructor's sections. */
export function sumGrades(list: readonly Grades[]): Grades {
  const graded = list.filter((g) => g.kind === "graded");
  if (graded.length === 0) {
    return noGrades;
  }
  const counts = Object.fromEntries(
    gpaGrades.map((grade) => [
      grade,
      graded.reduce((sum, g) => sum + g.counts[grade], 0),
    ]),
  ) as Record<GpaGrade, number>;
  return gradesFromCounts(counts);
}
