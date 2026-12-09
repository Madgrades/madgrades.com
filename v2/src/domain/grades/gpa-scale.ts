import type { GpaGrade } from "./grades.ts";

/** UW Madison's grade points, lowest first. */
export const gradeScale: readonly { grade: GpaGrade; points: number }[] = [
  { grade: "F", points: 0 },
  { grade: "D", points: 1 },
  { grade: "C", points: 2 },
  { grade: "BC", points: 2.5 },
  { grade: "B", points: 3 },
  { grade: "AB", points: 3.5 },
  { grade: "A", points: 4 },
];

/** Where a GPA sits on the letter scale: at a letter, or between two. */
export type GpaScalePlace =
  | { readonly kind: "near"; readonly grade: GpaGrade }
  | {
      readonly kind: "between";
      readonly lower: GpaGrade;
      readonly upper: GpaGrade;
    };

/** How close (in grade points) a GPA must be to read as that letter. */
const nearWithin = 0.1;

/**
 * The letter a GPA is within 0.1 of, or the two letters it falls between,
 * so 3.21 is between B and AB and 3.42 is about AB. GPAs are compared in
 * hundredths, as they are shown, so 3.40 counts as near AB.
 */
export function gpaScalePlace(gpa: number): GpaScalePlace {
  const hundredths = Math.round(Math.min(4, Math.max(0, gpa)) * 100);
  const near = gradeScale.find(
    (s) => Math.abs(hundredths - s.points * 100) <= nearWithin * 100,
  );
  if (near !== undefined) {
    return { kind: "near", grade: near.grade };
  }
  const upperIndex = gradeScale.findIndex((s) => s.points * 100 > hundredths);
  const lower = gradeScale[upperIndex - 1];
  const upper = gradeScale[upperIndex];
  if (lower === undefined || upper === undefined) {
    // Unreachable: 0 and 4 are letters, so a clamped GPA is near one or
    // strictly between two.
    return { kind: "near", grade: hundredths < 200 ? "F" : "A" };
  }
  return { kind: "between", lower: lower.grade, upper: upper.grade };
}
