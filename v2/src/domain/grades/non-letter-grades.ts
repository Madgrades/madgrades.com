/**
 * Non-letter grades reported by the UW-Madison registrar, in canonical display
 * order. None of these count toward GPA or A to F percentages.
 */
export const nonLetterGrades = [
  "S",
  "U",
  "CR",
  "N",
  "P",
  "I",
  "NW",
  "NR",
  "Other",
] as const;

export type NonLetterGrade = (typeof nonLetterGrades)[number];

/** How many students received each non-letter grade. */
export type NonLetterCounts = Readonly<Record<NonLetterGrade, number>>;

/**
 * Non-letter grades for a course, instructor, or subject: either none were
 * reported, or at least one non-letter grade has a count above zero.
 */
export type NonLetterGrades =
  | { readonly kind: "none" }
  | { readonly kind: "some"; readonly counts: NonLetterCounts };

export const noNonLetterGrades: NonLetterGrades = { kind: "none" };

/** Total count across all non-letter grade categories. */
export function nonLetterTotal(counts: NonLetterCounts): number {
  return nonLetterGrades.reduce((sum, grade) => sum + counts[grade], 0);
}

/** Non-letter grades from counts; all zeros becomes `noNonLetterGrades`. */
export function nonLetterFromCounts(counts: NonLetterCounts): NonLetterGrades {
  return nonLetterTotal(counts) > 0 ? { kind: "some", counts } : noNonLetterGrades;
}

/** Sums several non-letter grade totals (e.g., across offerings or sections). */
export function sumNonLetterGrades(
  list: readonly (NonLetterGrades | undefined)[],
): NonLetterGrades {
  const present = list.filter(
    (entry): entry is Extract<NonLetterGrades, { readonly kind: "some" }> =>
      entry?.kind === "some",
  );
  if (present.length === 0) {
    return noNonLetterGrades;
  }
  const counts = Object.fromEntries(
    nonLetterGrades.map((grade) => [
      grade,
      present.reduce((sum, entry) => sum + entry.counts[grade], 0),
    ]),
  ) as Record<NonLetterGrade, number>;
  return nonLetterFromCounts(counts);
}

/** One non-zero non-letter grade entry ready for display. */
export interface NonLetterEntry {
  readonly grade: NonLetterGrade;
  readonly count: number;
  /** Share of all reported grades (A to F plus non-letter). */
  readonly shareOfAll: number;
}

/**
 * Returns only non-zero non-letter grades in canonical order, with each
 * grade's share of all reported grades (`afTotal + nonLetterTotal`).
 */
export function nonLetterEntries(
  counts: NonLetterCounts,
  afTotal: number,
): readonly NonLetterEntry[] {
  const total = Math.max(0, afTotal) + nonLetterTotal(counts);
  if (total === 0) {
    return [];
  }
  return nonLetterGrades.flatMap((grade): NonLetterEntry[] => {
    const count = counts[grade];
    if (count <= 0) {
      return [];
    }
    return [{ grade, count, shareOfAll: count / total }];
  });
}
