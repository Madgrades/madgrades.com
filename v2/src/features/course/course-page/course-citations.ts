import type { VisitorApi } from "../../../api/server/madgrades-api.ts";
import {
  alignGpa,
  type AlignedGpa,
} from "../../../domain/course/compare-gpa.ts";
import type { CourseGrades } from "../../../domain/course/course.ts";
import type {
  CourseSelection,
  CourseView,
} from "../../../domain/course/course-view.ts";
import type { EnrollmentPoint } from "../../../domain/course/enrollment-history.ts";
import {
  buildTermCitations,
  type TermCitation,
} from "../../../domain/course/term-citations.ts";
import type { TermSource } from "../../../domain/course/term-source.ts";
import type { GradeCounts } from "../../../domain/grades/grades.ts";
import { termFromCode, type Term } from "../../../domain/terms/term.ts";
import {
  isTermInBounds,
  resolveTimeframe,
  type ResolvedTimeframe,
  type TermBounds,
  type TimeframePreset,
} from "../../../domain/terms/timeframe.ts";
import { t } from "../../../i18n/i18n.ts";
import { termName } from "../../../i18n/term-name.ts";
import { loadChrome, type Chrome } from "../../../site/load-chrome.ts";
import type { SourcesBlock } from "../../../ui/sources-calculation/sources-block.ts";
import {
  loadCourse,
  parseCourseSegment,
  selectionFromUrl,
  type CoursePageData,
} from "../load-course.ts";
import { selectionLabel, termRangeLabel } from "./course-labels.ts";
import { coursePageMessages as m } from "./course-page.messages.ts";
import { courseSourcesBlocks, type CourseFootnotes } from "./course-sources.ts";
import {
  scopeCourseToTimeframe,
  type ScopedCourseData,
} from "./course-timeframe.ts";
import { selectionTermGradeKinds } from "./grading-mode.ts";

/** Citation lists longer than this defer their rows until opened. */
export const lazyCitationThreshold = 6;

/** Anchor prefix for per-term GPA citations in the GPA by term card. */
export const gpaCitationIdPrefix = "gpa-term";

/** Anchor prefix for per-term enrollment citations in Enrollment history. */
export const enrollmentCitationIdPrefix = "enrollment-term";

/** Which course-page citation list `/courses/[code]/citations.json` serves. */
export type CourseCitationKind = "grades" | "gpa" | "enrollment" | "sources";

export interface GpaChartTerm {
  readonly termCode: number;
  readonly termLabel: string;
  readonly gpa: number | undefined;
  readonly counts: GradeCounts | undefined;
}

const wholeCourse = {
  instructorId: undefined,
  termCode: undefined,
} as const;

/** Appends selection, timeframe, and optional extra query params to a base path. */
export function courseQueryHref(
  base: string,
  options: {
    readonly instructorId?: string | undefined;
    readonly termCode?: number | undefined;
    readonly extraParams?: Readonly<Record<string, string>> | undefined;
    readonly params?: Readonly<Record<string, string>> | undefined;
  },
): string {
  const search = new URLSearchParams();
  if (options.params !== undefined) {
    for (const [key, value] of Object.entries(options.params)) {
      search.set(key, value);
    }
  }
  if (options.instructorId !== undefined) {
    search.set("instructorId", options.instructorId);
  }
  if (options.termCode !== undefined) {
    search.set("termCode", String(options.termCode));
  }
  if (options.extraParams !== undefined) {
    for (const [key, value] of Object.entries(options.extraParams)) {
      search.set(key, value);
    }
  }
  const query = search.toString();
  return query === "" ? base : `${base}?${query}`;
}

/**
 * Builds the URL for a deferred course-page fragment endpoint, keeping the
 * active selection and timeframe parameters.
 */
export function coursePartialHref(
  courseCode: string,
  endpoint: "instructors" | "citations",
  options: {
    readonly selection?: CourseSelection | undefined;
    readonly extraTimeframeParams?:
      Readonly<Record<string, string>> | undefined;
    readonly params?: Readonly<Record<string, string>> | undefined;
  },
): string {
  return courseQueryHref(
    `/courses/${encodeURIComponent(courseCode)}/${endpoint}.json`,
    {
      instructorId: options.selection?.instructorId,
      termCode: options.selection?.termCode,
      extraParams: options.extraTimeframeParams,
      params: options.params,
    },
  );
}

/** Loaded and timeframe-scoped course data shared by deferred fragment endpoints. */
export interface ScopedCourseFragment {
  readonly chrome: Chrome;
  readonly data: Extract<CoursePageData, { readonly kind: "ready" }>;
  readonly resolved: ResolvedTimeframe;
  readonly scoped: ScopedCourseData;
}

/** Loads a course and scopes it to the request's timeframe, or returns undefined if not found. */
export async function loadScopedCourseFragment(
  api: VisitorApi,
  code: string,
  searchParams: URLSearchParams,
  timeframePreset: TimeframePreset | undefined,
): Promise<ScopedCourseFragment | undefined> {
  const parsed = parseCourseSegment(code);
  if (parsed.kind !== "course") {
    return undefined;
  }
  const selection = selectionFromUrl(searchParams);
  const [chrome, { first: data }] = await Promise.all([
    loadChrome(api),
    loadCourse(api, parsed.key, selection, undefined),
  ]);
  if (data.kind !== "ready") {
    return undefined;
  }
  const resolved = resolveTimeframe(searchParams, timeframePreset);
  const scoped = scopeCourseToTimeframe(
    data.view,
    data.courseGrades,
    resolved.timeframe,
    chrome.updatedTermCode,
  );
  return { chrome, data, resolved, scoped };
}

/**
 * Aligns the course's GPA series (course alone, or course beside the selected
 * instructor) and pairs each term with the GPA and counts its citation shows.
 */
export function courseGpaChartData(
  view: CourseView,
  instructorName: string | undefined,
): {
  readonly gpa: AlignedGpa;
  readonly gpaChartTerms: readonly GpaChartTerm[];
} {
  const gpa =
    instructorName === undefined
      ? alignGpa([view.gpaSeries])
      : alignGpa([view.cumulativeGpaSeries, view.gpaSeries]);
  const gpaChartTerms = gpa.terms.map((term, index) => ({
    termCode: term.code,
    termLabel: termName(term),
    gpa: gpa.values[1]?.[index] ?? gpa.values[0]?.[index],
    counts: gpa.counts[1]?.[index] ?? gpa.counts[0]?.[index],
  }));
  return { gpa, gpaChartTerms };
}

/** Terms in scope with only non-letter grades (no GPA, still cited). */
export function nonLetterOnlyTerms(
  scope: Pick<CourseSelection, "instructorId" | "termCode">,
  courseGrades: CourseGrades | undefined,
  bounds: TermBounds | undefined,
): readonly Term[] | undefined {
  if (courseGrades === undefined) {
    return undefined;
  }
  return selectionTermGradeKinds(scope, courseGrades, bounds).flatMap(
    (kinds) =>
      kinds.letters === 0 ? (termFromCode(kinds.termCode) ?? []) : [],
  );
}

/** Per-term citations for the GPA by term card (every term with its math). */
export function buildCourseGpaCitations(
  gpaChartTerms: readonly GpaChartTerm[],
  sources: ReadonlyMap<number, TermSource>,
  selectedTermCode: number | undefined,
): readonly TermCitation[] {
  return buildTermCitations({
    terms: gpaChartTerms,
    sources,
    selectedTermCode,
    reportable: true,
  });
}

/** Per-term citations for the Grade distribution card when no single term is picked. */
export function buildCourseGradeCitations(input: {
  readonly gpaChartTerms: readonly GpaChartTerm[];
  readonly courseNonLetterTerms: readonly Term[] | undefined;
  readonly bounds: TermBounds | undefined;
  readonly sources: ReadonlyMap<number, TermSource>;
  readonly termCode: number | undefined;
}): readonly TermCitation[] | undefined {
  if (input.termCode !== undefined) {
    return undefined;
  }
  return buildTermCitations({
    terms: [
      ...input.gpaChartTerms.filter((entry) =>
        isTermInBounds(entry.termCode, input.bounds),
      ),
      ...(input.courseNonLetterTerms ?? []).map((term) => ({
        termCode: term.code,
        termLabel: termName(term),
      })),
    ],
    sources: input.sources,
    reportable: true,
  });
}

/** Per-term Departmental Instructional Report citations for Enrollment history. */
export function buildEnrollmentCitations(
  points: readonly EnrollmentPoint[],
  sources: ReadonlyMap<number, TermSource>,
): readonly TermCitation[] {
  return buildTermCitations({
    terms: points.flatMap((point) =>
      point.students === undefined
        ? []
        : [{ termCode: point.term.code, termLabel: termName(point.term) }],
    ),
    sources,
    reportable: true,
    report: "instructional",
  });
}

/** Builds the course page's Sources & calculation blocks (selection + cumulative). */
export function buildCourseSourcesBlocks(input: {
  readonly view: CourseView;
  readonly scoped: ScopedCourseData;
  readonly courseGrades: CourseGrades | undefined;
  readonly sources: ReadonlyMap<number, TermSource>;
  readonly footnotes?: CourseFootnotes | undefined;
}): readonly SourcesBlock[] {
  const { view, scoped, courseGrades, sources, footnotes } = input;
  const comparing =
    view.selection.instructorId !== undefined ||
    view.selection.termCode !== undefined;
  const headlineIsSelection = comparing && scoped.grades.kind === "graded";
  const sourcesShowSelection =
    headlineIsSelection || (comparing && scoped.nonLetter.kind === "some");
  const chosenTerm =
    view.termOptions.find((term) => term.code === view.selection.termCode) ??
    (view.selection.termCode === undefined
      ? undefined
      : termFromCode(view.selection.termCode));
  const range = termRangeLabel(scoped.selectionRange);
  const selectionSpan =
    view.selection.termCode === undefined ? range : undefined;
  const heroRange = termRangeLabel(scoped.cumulativeRange);
  const courseNonLetterTerms = nonLetterOnlyTerms(
    wholeCourse,
    courseGrades,
    scoped.effectiveBounds,
  );
  const firstNonLetterTerm = courseNonLetterTerms?.[0];
  const lastNonLetterTerm = courseNonLetterTerms?.at(-1);
  const cumulativeSourcesRange =
    scoped.cumulative.kind === "none" &&
    firstNonLetterTerm !== undefined &&
    lastNonLetterTerm !== undefined
      ? termRangeLabel({ first: firstNonLetterTerm, last: lastNonLetterTerm })
      : heroRange;
  return courseSourcesBlocks({
    selection: sourcesShowSelection
      ? {
          label: selectionLabel(view),
          range: selectionSpan,
          grades: scoped.grades,
          nonLetter: scoped.nonLetter,
          series: view.gpaSeries,
          nonLetterTerms: nonLetterOnlyTerms(
            view.selection,
            courseGrades,
            scoped.effectiveBounds,
          ),
          term: chosenTerm,
        }
      : undefined,
    cumulative: {
      label: t(m.allInstructors),
      range: cumulativeSourcesRange,
      grades: scoped.cumulative,
      nonLetter: scoped.cumulativeNonLetter,
      series:
        view.cumulativeGpaSeries.length > 0
          ? view.cumulativeGpaSeries
          : view.gpaSeries,
      nonLetterTerms: courseNonLetterTerms,
    },
    bounds: scoped.effectiveBounds,
    sources,
    footnotes,
  });
}
