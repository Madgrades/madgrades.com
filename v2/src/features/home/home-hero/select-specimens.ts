import type { Grades } from "../../../domain/grades/grades.ts";

/** Entity type represented by a Home hero specimen card frame. */
export type HomeSpecimenKind = "course" | "subject" | "semester";

/** One entity's grade distribution shown in the Home hero specimen card. */
export interface HomeSpecimen {
  readonly kind: HomeSpecimenKind;
  readonly name: string;
  readonly href: string;
  readonly graded: number;
  readonly grades: Grades;
}

export interface SelectSpecimensOptions {
  /** Keep Mathematics first and stable order for hermetic e2e and goldens. */
  readonly deterministic?: boolean;
  /** Random source in [0, 1); defaults to Math.random. */
  readonly random?: () => number;
}

/**
 * Orders the Home hero specimen pool for page load. Keeps Mathematics first
 * when deterministic (hermetic tests/goldens); otherwise Fisher-Yates shuffles
 * so visitors see a fresh course, subject, or semester on each load.
 */
export function selectSpecimens(
  specimens: readonly HomeSpecimen[],
  options: SelectSpecimensOptions = {},
): readonly HomeSpecimen[] {
  const { deterministic = false, random = Math.random } = options;
  const graded = specimens.filter((s) => s.grades.kind === "graded");
  if (graded.length <= 1) {
    return graded;
  }

  if (deterministic) {
    const mathIndex = graded.findIndex(
      (s) => s.kind === "subject" && s.name === "Mathematics",
    );
    if (mathIndex <= 0) {
      return graded;
    }
    const math = graded[mathIndex];
    if (math === undefined) {
      return graded;
    }
    return [
      math,
      ...graded.slice(0, mathIndex),
      ...graded.slice(mathIndex + 1),
    ];
  }

  const shuffled = [...graded];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.max(0, Math.floor(random() * (i + 1))));
    const current = shuffled[i];
    const swap = shuffled[j];
    if (current !== undefined && swap !== undefined) {
      shuffled[i] = swap;
      shuffled[j] = current;
    }
  }
  return shuffled;
}
