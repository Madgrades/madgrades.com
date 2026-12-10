import {
  gpaGrades,
  gradedTotal,
  type GpaGrade,
  type GradeCounts,
} from "./grades.ts";
import {
  nonLetterTotal,
  type NonLetterGrades,
} from "./non-letter-grades.ts";

/** UW-Madison grade point weights for each GPA letter grade. */
export const gpaPointWeights: Readonly<Record<GpaGrade, number>> = {
  A: 4.0,
  AB: 3.5,
  B: 3.0,
  BC: 2.5,
  C: 2.0,
  D: 1.0,
  F: 0,
};

const weightLabels: Readonly<Record<GpaGrade, string>> = {
  A: "4.0",
  AB: "3.5",
  B: "3.0",
  BC: "2.5",
  C: "2.0",
  D: "1.0",
  F: "0",
};

/** One term in the weighted GPA numerator: `count * weight`. */
export interface GpaMathTerm {
  readonly grade: GpaGrade;
  readonly count: number;
  readonly weight: number;
  readonly weightLabel: string;
  readonly product: number;
}

/** Exact arithmetic breakdown of a weighted GPA calculation. */
export interface GpaMathBreakdown {
  readonly terms: readonly GpaMathTerm[];
  readonly weightedSum: number;
  readonly totalGraded: number;
  readonly gpa: number;
  readonly excludedNonLetter: number;
}

/**
 * Computes the exact weighted GPA numerator terms, weighted sum, A to F total,
 * resulting GPA, and excluded non-letter count for a graded distribution.
 */
export function buildGpaMath(
  counts: GradeCounts,
  nonLetter?: NonLetterGrades,
): GpaMathBreakdown {
  const terms: GpaMathTerm[] = gpaGrades.map((grade) => {
    const count = counts[grade];
    const weight = gpaPointWeights[grade];
    return {
      grade,
      count,
      weight,
      weightLabel: weightLabels[grade],
      product: count * weight,
    };
  });
  const weightedSum = terms.reduce((sum, term) => sum + term.product, 0);
  const totalGraded = gradedTotal(counts);
  const gpa = totalGraded > 0 ? weightedSum / totalGraded : 0;
  const excludedNonLetter =
    nonLetter?.kind === "some" ? nonLetterTotal(nonLetter.counts) : 0;
  return {
    terms,
    weightedSum,
    totalGraded,
    gpa,
    excludedNonLetter,
  };
}
