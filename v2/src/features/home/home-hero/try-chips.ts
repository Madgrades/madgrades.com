import type { Term } from "../../../domain/terms/term.ts";
import { termPath } from "../../../domain/terms/term-slug.ts";
import { termName } from "../../../i18n/term-name.ts";
import type { TryChip } from "../../../islands/search-box/suggestions.ts";

/**
 * Curated pools of popular UW-Madison courses, subjects, and instructors for
 * the home hero's Try chips. Each label is kept short (at most 14 characters)
 * so 3 chips fit on a single row on 375px phones without wrapping or clipping.
 */
export const tryCoursePool = [
  "COMP SCI 300",
  "ECON 101",
  "PSYCH 202",
  "CHEM 343",
  "MUSIC 113",
  "CHEM 103",
  "MATH 222",
  "STAT 301",
] as const;

export const trySubjectPool = [
  "Mathematics",
  "Economics",
  "Psychology",
  "Chemistry",
  "Statistics",
  "Biology",
  "History",
  "Physics",
] as const;

export const tryInstructorPool = [
  "Marc Renault",
  "Gage Bonner",
  "Patti Coffey",
  "Jim Skrentny",
  "Peter Timbie",
  "Jeff Henriques",
] as const;

/** Maximum length for any single chip label. */
export const maxTryChipLength = 14;

/** Maximum total characters across the 3 chips so they stay on one phone row. */
export const maxTryCombinedLength = 32;

function pickFrom<T>(items: readonly T[], random: () => number): T {
  const index = Math.min(
    items.length - 1,
    Math.max(0, Math.floor(random() * items.length)),
  );
  return items[index] as T;
}

export interface SelectTryChipsOptions {
  /** The current or upcoming semester, if available from the API. */
  readonly nextTerm?: Term | undefined;
  /** Random source in [0, 1); defaults to Math.random. */
  readonly random?: () => number;
  /** Pin to the first curated trio so hermetic e2e and goldens stay stable. */
  readonly deterministic?: boolean;
}

/**
 * Picks 3 balanced Try chips for the home hero on the server:
 * 1 popular course, 1 subject or instructor, and the current/upcoming semester
 * (falling back to the other entity pool when no semester is available).
 */
export function selectTryChips(
  options: SelectTryChipsOptions = {},
): readonly TryChip[] {
  const { nextTerm, random = Math.random, deterministic = false } = options;

  const semesterChip: TryChip | undefined =
    nextTerm === undefined
      ? undefined
      : {
          kind: "link",
          label: termName(nextTerm),
          href: termPath(nextTerm),
        };

  if (deterministic) {
    const course = tryCoursePool[0];
    const subject = trySubjectPool[0];
    if (semesterChip !== undefined) {
      return [
        { kind: "query", label: course },
        { kind: "query", label: subject },
        semesterChip,
      ];
    }
    return [
      { kind: "query", label: course },
      { kind: "query", label: subject },
      { kind: "query", label: tryInstructorPool[0] },
    ];
  }

  const course = pickFrom(tryCoursePool, random);
  const useInstructor = random() >= 0.5;
  const primaryPool: readonly string[] = useInstructor
    ? tryInstructorPool
    : trySubjectPool;
  const fallbackPool: readonly string[] = useInstructor
    ? trySubjectPool
    : tryInstructorPool;
  const fallbackDefault = useInstructor
    ? trySubjectPool[0]
    : tryInstructorPool[0];

  if (semesterChip !== undefined) {
    const remaining =
      maxTryCombinedLength - course.length - semesterChip.label.length;
    const fitting = primaryPool.filter((item) => item.length <= remaining);
    const fallbackFitting = fallbackPool.filter(
      (item) => item.length <= remaining,
    );
    const second =
      fitting.length > 0
        ? pickFrom(fitting, random)
        : fallbackFitting.length > 0
          ? pickFrom(fallbackFitting, random)
          : fallbackDefault;
    return [
      { kind: "query", label: course },
      { kind: "query", label: second },
      semesterChip,
    ];
  }

  const second = pickFrom(primaryPool, random);
  const remaining = maxTryCombinedLength - course.length - second.length;
  const fittingThird = fallbackPool.filter((item) => item.length <= remaining);
  const third =
    fittingThird.length > 0 ? pickFrom(fittingThird, random) : fallbackDefault;

  return [
    { kind: "query", label: course },
    { kind: "query", label: second },
    { kind: "query", label: third },
  ];
}
