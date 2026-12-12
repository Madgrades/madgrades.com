import type { Course, Subject } from "../../../domain/course/course.ts";
import type { CourseView } from "../../../domain/course/course-view.ts";
import type { Term } from "../../../domain/terms/term.ts";
import type { Timeframe } from "../../../domain/terms/timeframe.ts";
import { subjectPath } from "../../../domain/url/entity-path.ts";
import { t } from "../../../i18n/i18n.ts";
import { termName } from "../../../i18n/term-name.ts";
import { timeframeToggleMessages as tm } from "../../../ui/timeframe-toggle/timeframe-toggle.messages.ts";
import { coursePageMessages as m } from "./course-page.messages.ts";

/** The course's codes, such as ["COMP SCI 577"], one per subject. */
export function subjectCodes(
  course: Pick<Course, "subjectCodes" | "number">,
  subjects: ReadonlyMap<string, Subject>,
): string[] {
  return course.subjectCodes.map(
    (code) => `${subjects.get(code)?.abbreviation ?? code} ${course.number}`,
  );
}

/** One listing of a course: its label and the subject it is listed under. */
export interface Listing {
  /** Such as `COMP SCI 252`. */
  readonly label: string;
  /**
   * The subject's registrar code, such as `266`, which its page uses;
   * undefined for a course listed under no subject.
   */
  readonly subject: string | undefined;
  /** The subject's canonical page path, when listed under a subject. */
  readonly subjectHref?: string | undefined;
}

/** The listings a course page's heading shows. */
export interface HeadingListings {
  /** The main listing, such as `COMP SCI 252`: the one most students took. */
  readonly main: Listing;
  /** The next listings, shown after it. */
  readonly also: readonly Listing[];
  /** The rest, counted as "+N more". */
  readonly more: readonly Listing[];
}

/** How many listings are shown after the main one before "+N more". */
const alsoShown = 2;

/**
 * The heading's listings: the latest term's, the one most students took
 * first, as the API orders `latestSubjectCodes`. A course without them
 * falls back to every subject it was listed under.
 */
export function headingListings(
  course: Pick<Course, "subjectCodes" | "number">,
  latestSubjectCodes: readonly string[],
  subjects: ReadonlyMap<string, Subject>,
): HeadingListings {
  const codes =
    latestSubjectCodes.length > 0 ? latestSubjectCodes : course.subjectCodes;
  const labels = subjectCodes(
    { subjectCodes: codes, number: course.number },
    subjects,
  );
  const listings = codes.map((subject, i) => ({
    label: labels[i] ?? course.number,
    subject,
    subjectHref: subjectPath(subjects.get(subject) ?? { code: subject }),
  }));
  return {
    main: listings[0] ?? { label: course.number, subject: undefined },
    also: listings.slice(1, 1 + alsoShown),
    more: listings.slice(1 + alsoShown),
  };
}

/**
 * Clean, bounded `<title>` prefix for a course page (before ` - Madgrades`):
 * - 1 to 2 subjects: `Introduction to Algorithms (COMP SCI 577)`
 * - 3+ cross-listed subjects (or none): the course title alone, keeping all
 *   cross-listed codes in `<meta name="description">`.
 */
export function coursePageTitle(
  title: string,
  listings: HeadingListings,
): string {
  const all = [listings.main, ...listings.also, ...listings.more].filter(
    (listing) => listing.subject !== undefined,
  );
  if (all.length >= 1 && all.length <= 2) {
    return `${title} (${all.map((listing) => listing.label).join(", ")})`;
  }
  return title;
}

/**
 * The picked selection's name: an instructor, a semester, or both, such as
 * "Marc Renault (Fall 2024)". With nothing picked, "All semesters, all
 * instructors", as the course comparison page labels a course.
 */
export function selectionLabel(view: CourseView): string {
  const instructor = view.instructorOptions.find(
    (i) => i.id === view.selection.instructorId,
  );
  const term = view.termOptions.find((t) => t.code === view.selection.termCode);
  if (instructor !== undefined && term !== undefined) {
    return t(m.instructorAndTerm, {
      instructor: instructor.name,
      term: termName(term),
    });
  }
  return (
    instructor?.name ??
    (term === undefined ? undefined : termName(term)) ??
    t(m.seriesEveryone)
  );
}

/**
 * The grade chart's grey series beside a picked semester or instructor: it
 * names what the selection narrows. A picked semester sits beside all
 * semesters (or the chosen timeframe), a picked instructor beside all
 * instructors, and both beside all semesters and all instructors.
 */
export function baselineSeriesLabel(
  selection: CourseView["selection"],
  timeframe: Timeframe,
): string {
  if (selection.termCode === undefined) {
    return t(m.allInstructors);
  }
  if (selection.instructorId === undefined) {
    return timeframe.kind === "custom"
      ? t(m.customRangeLabel)
      : timeframe.preset === "all"
        ? t(m.seriesAllSemesters)
        : t(timeframe.preset === "5y" ? tm.fiveYears : tm.tenYears);
  }
  return timeframe.kind === "custom"
    ? t(m.seriesCustomEveryone)
    : timeframe.preset === "all"
      ? t(m.seriesEveryone)
      : t(m.seriesTimeframeEveryone, {
          timeframe: t(timeframe.preset === "5y" ? tm.fiveYears : tm.tenYears),
        });
}

/**
 * The grade chart's header: which semesters and which instructors it counts,
 * such as "All semesters, all instructors" or "Fall 2025, Chelsea Andrews".
 * A picked semester is named; otherwise the timeframe says which semesters.
 * One whole message per state, so translators never join pieces and a long
 * language can shorten the ones on the first screen.
 */
export function scopeTitle(
  view: Pick<CourseView, "instructorOptions" | "termOptions" | "selection">,
  timeframe: Timeframe,
): string {
  const instructor = view.instructorOptions.find(
    (i) => i.id === view.selection.instructorId,
  )?.name;
  const term = view.termOptions.find((t) => t.code === view.selection.termCode);
  if (term !== undefined) {
    return instructor === undefined
      ? t(m.cardTitleTerm, { term: termName(term) })
      : t(m.cardTitleTermInstructor, { term: termName(term), instructor });
  }
  if (timeframe.kind === "custom") {
    return instructor === undefined
      ? t(m.cardTitleCustom)
      : t(m.cardTitleCustomInstructor, { instructor });
  }
  if (timeframe.preset === "all") {
    return instructor === undefined
      ? t(m.cardTitleScopeAll)
      : t(m.cardTitleInstructor, { instructor });
  }
  const label = t(timeframe.preset === "5y" ? tm.fiveYears : tm.tenYears);
  return instructor === undefined
    ? t(m.cardTitleTimeframe, { timeframe: label })
    : t(m.cardTitleTimeframeInstructor, { timeframe: label, instructor });
}

/**
 * The first and last graded terms across the whole course, so the heading
 * span always matches `view.cumulative` even when a semester or instructor
 * filter narrows `view.range`.
 */
export function cumulativeTermRange(
  view: Pick<CourseView, "cumulativeGpaSeries" | "gpaSeries" | "range">,
): { readonly first: Term; readonly last: Term } | undefined {
  const series =
    view.cumulativeGpaSeries.length > 0
      ? view.cumulativeGpaSeries
      : view.gpaSeries;
  let first: Term | undefined;
  let last: Term | undefined;
  for (const point of series) {
    if (point.kind !== "graded") continue;
    if (first === undefined || point.term.code < first.code) {
      first = point.term;
    }
    if (last === undefined || point.term.code > last.code) {
      last = point.term;
    }
  }
  if (first !== undefined && last !== undefined) {
    return { first, last };
  }
  return view.range;
}

/** Formats a term range as a single term or "First to Last". */
export function termRangeLabel(
  range: { readonly first: Term; readonly last: Term } | undefined,
): string | undefined {
  if (range === undefined) return undefined;
  return range.first.code === range.last.code
    ? termName(range.first)
    : t(m.range, {
        first: termName(range.first),
        last: termName(range.last),
      });
}
