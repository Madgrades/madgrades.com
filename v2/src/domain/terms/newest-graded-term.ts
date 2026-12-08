import type { CourseGrades } from "../course/course.ts";
import type { Term } from "./term.ts";

/**
 * The newest term any of `grades` has grades in. The API lists terms with
 * offerings, so the newest of those (such as a term in progress) can have
 * none yet; v1 named the newest term with grades.
 */
export function newestGradedTerm(
  terms: ReadonlyMap<number, Term>,
  grades: readonly (CourseGrades | undefined)[],
): Term | undefined {
  const graded = grades.flatMap((g) =>
    (g?.offerings ?? [])
      .filter((o) => o.grades.kind === "graded")
      .map((o) => o.termCode),
  );
  return graded.length === 0 ? undefined : terms.get(Math.max(...graded));
}
