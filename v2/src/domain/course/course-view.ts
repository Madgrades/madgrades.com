import {
  gpaOf,
  sumGrades,
  type GradeCounts,
  type Grades,
} from "../grades/grades.ts";
import { byCode, type Term } from "../terms/term.ts";
import type { CourseGrades, Instructor, OfferingGrades } from "./course.ts";

/** What the course page shows: everything, one instructor, one term, or both. */
export interface CourseSelection {
  readonly instructorId: string | undefined;
  readonly termCode: number | undefined;
}

/** A point of the GPA over time chart. */
export type GpaPoint =
  | {
      readonly kind: "graded";
      readonly term: Term;
      readonly counts: GradeCounts;
    }
  | { readonly kind: "no-grades"; readonly term: Term };

/**
 * A choice in the instructor picker: the instructor's GPA in the course and
 * the first and last years they taught it.
 */
export interface InstructorOption {
  readonly id: string;
  readonly name: string;
  readonly gpa: number | undefined;
  readonly years: { readonly first: number; readonly last: number } | undefined;
  /** The code of the last term they taught it, for ordering latest first. */
  readonly lastTermCode: number;
}

/** A choice in the term picker, with the offering's GPA that term. */
export type TermOption = Term & { readonly gpa: number | undefined };

/** The course page's state for a selection, ready to render. */
export interface CourseView {
  /** Instructors with grades, only those who taught the selected term. */
  readonly instructorOptions: readonly InstructorOption[];
  /** Terms with grades for the selected instructor, newest first. */
  readonly termOptions: readonly TermOption[];
  readonly selection: CourseSelection;
  /** The whole course's grades, which a selection is compared against. */
  readonly cumulative: Grades;
  readonly grades: Grades;
  /** The first and last terms with grades in the selection. */
  readonly range: { readonly first: Term; readonly last: Term } | undefined;
  /** The selection's GPA over time, oldest first; gaps where none were given. */
  readonly gpaSeries: readonly GpaPoint[];
  /** The whole course's GPA over time, drawn behind a selected instructor's. */
  readonly cumulativeGpaSeries: readonly GpaPoint[];
}

function instructorGradesIn(
  offering: OfferingGrades,
  instructorId: string,
): Grades {
  return sumGrades(
    offering.sections
      .filter((s) => s.instructorIds.includes(instructorId))
      .map((s) => s.grades),
  );
}

function gpaOrUndefined(grades: Grades | undefined): number | undefined {
  return grades?.kind === "graded" ? gpaOf(grades.counts) : undefined;
}

/** The grades of an offering for the selection's instructor, if any. */
function offeringGrades(
  offering: OfferingGrades,
  instructorId: string | undefined,
): Grades {
  return instructorId === undefined
    ? offering.grades
    : instructorGradesIn(offering, instructorId);
}

/**
 * Builds the course page for a selection. An instructor or term that the
 * course doesn't have is dropped from the selection, so a stale link shows
 * the whole course rather than an empty chart.
 */
export function buildCourseView(input: {
  grades: CourseGrades;
  terms: ReadonlyMap<number, Term>;
  instructors: ReadonlyMap<string, Instructor>;
  offeredTermCodes: readonly number[];
  selection: CourseSelection;
  compare: (a: string, b: string) => number;
}): CourseView {
  const { grades, terms, instructors } = input;

  const instructorId = grades.instructors.has(
    input.selection.instructorId ?? "",
  )
    ? input.selection.instructorId
    : undefined;

  const gradedOfferings = grades.offerings
    .map((o) => ({ offering: o, grades: offeringGrades(o, instructorId) }))
    .filter((o) => o.grades.kind === "graded");

  const termOptions: TermOption[] = gradedOfferings
    .flatMap((o) => {
      const term = terms.get(o.offering.termCode);
      return term === undefined
        ? []
        : [{ ...term, gpa: gpaOrUndefined(o.offering.grades) }];
    })
    .sort(byCode)
    .reverse();

  const termCode = termOptions.some((t) => t.code === input.selection.termCode)
    ? input.selection.termCode
    : undefined;

  // As v1 did: once a term is chosen, only its instructors are offered.
  const termOffering = grades.offerings.find((o) => o.termCode === termCode);
  const taught = (id: string) =>
    termOffering === undefined ||
    termOffering.sections.some((s) => s.instructorIds.includes(id));
  // The terms each instructor taught, in one pass over the sections rather
  // than one per instructor, which a course with hundreds of instructors
  // and offerings (Research 990) spent most of its render on.
  const taughtTerms = new Map<string, number[]>();
  for (const offering of grades.offerings) {
    const ids = new Set(offering.sections.flatMap((s) => s.instructorIds));
    for (const id of ids) {
      const codes = taughtTerms.get(id);
      if (codes === undefined) {
        taughtTerms.set(id, [offering.termCode]);
      } else {
        codes.push(offering.termCode);
      }
    }
  }
  // Latest to earliest: whoever taught the course most recently comes first.
  const instructorOptions = [...grades.instructors]
    .filter(([id]) => taught(id))
    .map(([id, total]): InstructorOption => {
      const codes = [...(taughtTerms.get(id) ?? [])].sort((a, b) => a - b);
      const first = terms.get(codes[0] ?? -1);
      const last = terms.get(codes.at(-1) ?? -1);
      return {
        id,
        name: instructors.get(id)?.name ?? id,
        gpa: gpaOrUndefined(total),
        years:
          first && last ? { first: first.year, last: last.year } : undefined,
        lastTermCode: codes.at(-1) ?? 0,
      };
    })
    .sort(
      (a, b) =>
        b.lastTermCode - a.lastTermCode || input.compare(a.name, b.name),
    );

  const selected =
    termCode === undefined
      ? gradedOfferings
      : gradedOfferings.filter((o) => o.offering.termCode === termCode);

  const shown: Grades =
    termCode === undefined && instructorId === undefined
      ? grades.total
      : instructorId !== undefined && termCode === undefined
        ? (grades.instructors.get(instructorId) ?? sumGrades([]))
        : sumGrades(selected.map((o) => o.grades));

  const selectedTerms = selected
    .map((o) => terms.get(o.offering.termCode))
    .filter((t) => t !== undefined)
    .sort(byCode);
  const first = selectedTerms[0];
  const last = selectedTerms.at(-1);

  return {
    instructorOptions,
    termOptions,
    selection: { instructorId, termCode },
    cumulative: grades.total,
    grades: shown,
    range: first && last ? { first, last } : undefined,
    gpaSeries: gpaSeries(input, instructorId),
    cumulativeGpaSeries: gpaSeries(input, undefined),
  };
}

/**
 * The GPA over time: every fall and spring term the course was offered in,
 * oldest first. Terms with grades are points; offered terms without grades
 * (the current term, before grades are published) are gaps, never zeros.
 * Summers never have grade reports, so they are left out unless graded.
 */
function gpaSeries(
  input: {
    grades: CourseGrades;
    terms: ReadonlyMap<number, Term>;
    offeredTermCodes: readonly number[];
  },
  instructorId: string | undefined,
): readonly GpaPoint[] {
  const byTerm = new Map(input.grades.offerings.map((o) => [o.termCode, o]));
  const codes = new Set([...input.offeredTermCodes, ...byTerm.keys()]);
  const points: GpaPoint[] = [];
  for (const code of [...codes].sort((a, b) => a - b)) {
    const term = input.terms.get(code);
    if (term === undefined) {
      continue;
    }
    const offering = byTerm.get(code);
    const grades =
      offering === undefined
        ? undefined
        : offeringGrades(offering, instructorId);
    if (grades?.kind === "graded") {
      points.push({ kind: "graded", term, counts: grades.counts });
    } else if (instructorId === undefined && term.season !== "summer") {
      points.push({ kind: "no-grades", term });
    }
  }
  // Leading terms without grades say nothing; trailing ones (the current
  // term) say grades aren't published yet.
  const firstGraded = points.findIndex((p) => p.kind === "graded");
  return firstGraded === -1 ? [] : points.slice(firstGraded);
}
