import type {
  CoursePageCourse,
  VisitorApi,
} from "../../api/server/madgrades-api.ts";
import type { Subject } from "../../domain/course/course.ts";
import {
  guidePdfHref,
  type CatalogDesignations,
} from "../../domain/course/course-tags.ts";
import { levelOf, roughly } from "../../domain/course/course-cues.ts";
import { gpaScalePlace } from "../../domain/grades/gpa-scale.ts";
import { gpaOf, gradedTotal } from "../../domain/grades/grades.ts";
import {
  normalizeShortlistCodes,
  type ShortlistCourse,
} from "../../domain/shortlist/shortlist.ts";
import {
  defaultTimeframe,
  type Timeframe,
} from "../../domain/terms/timeframe.ts";
import { coursePath } from "../../domain/url/entity-path.ts";
import { t } from "../../i18n/i18n.ts";
import { termName } from "../../i18n/term-name.ts";
import { gpaScaleMessages } from "../../ui/gpa-scale/gpa-scale.messages.ts";
import { formatGuideCitation } from "../../ui/source-attribution/guide-citation.ts";
import { timeframePopoverMessages as pm } from "../../ui/timeframe-popover/timeframe-popover.messages.ts";
import { headingListings } from "../course/course-page/course-labels.ts";
import { coursePageMessages } from "../course/course-page/course-page.messages.ts";
import { designationRow } from "../course/course-tags/designation-rows.ts";
import { scopeCourseToTimeframe } from "../course/course-page/course-timeframe.ts";
import { summarizeOfferings } from "../course/offering-pattern/offering-pattern.ts";

function formatGpaPlace(gpa: number): string {
  const place = gpaScalePlace(gpa);
  return place.kind === "near"
    ? t(gpaScaleMessages.near, { grade: place.grade })
    : t(gpaScaleMessages.between, { lower: place.lower, upper: place.upper });
}

function gradedPerYearOf(entry: CoursePageCourse): number {
  const series =
    entry.view.cumulativeGpaSeries.length > 0
      ? entry.view.cumulativeGpaSeries
      : entry.view.gpaSeries;
  if (series.length === 0) {
    return 0;
  }
  const latestYear = Math.max(...series.map((p) => p.term.year));
  let total = 0;
  for (const point of series) {
    if (point.kind === "graded" && point.term.year >= latestYear - 2) {
      total += gradedTotal(point.counts);
    }
  }
  return roughly(Math.round(total / 3));
}

/**
 * The Course Designation categories the shortlist's Gen Ed and Breadth row
 * shows, as the Guide prints them: the university's Gen Eds (Core GenEd,
 * Communication and Quantitative Reasoning, Ethnic Studies) and breadth.
 */
const genEdCategories: ReadonlySet<string> = new Set([
  "Core GenEd",
  "Comm QR",
  "Ethnic St",
  "Breadth",
]);

/** The Gen Ed and Level cells of a course's designations, in plain words. */
function catalogCells(
  designations: CatalogDesignations | undefined,
): Pick<ShortlistCourse, "genEd" | "catalogLevel" | "catalogSource"> {
  const printed = designations?.designations ?? [];
  const genEd = printed
    .filter((designation) => genEdCategories.has(designation.category))
    .map(designationRow)
    .map(({ label, value, href }) => ({ label, value, href }));
  const level = printed.find((designation) => designation.category === "Level");
  const hasTags = genEd.length > 0 || level !== undefined;
  return {
    ...(genEd.length === 0 ? {} : { genEd }),
    ...(level === undefined
      ? {}
      : { catalogLevel: designationRow(level).value }),
    ...(hasTags && designations !== undefined
      ? {
          catalogSource: {
            label: formatGuideCitation(
              designations.academicYear,
              designations.page,
            ),
            href: guidePdfHref(designations),
          },
        }
      : {}),
  };
}

export interface ShortlistLoadOptions {
  readonly currentYear?: number | undefined;
  /** Whether the Labs `catalog-tags` flag is on: it adds the Guide's labels. */
  readonly catalogTags?: boolean | undefined;
  readonly timeframe?: Timeframe | undefined;
  readonly anchorTermCode?: number | undefined;
}

function toShortlistCourse(
  entry: CoursePageCourse,
  subjects: ReadonlyMap<string, Subject>,
  options: ShortlistLoadOptions,
): ShortlistCourse {
  const { course, view } = entry;
  const scoped = scopeCourseToTimeframe(
    view,
    undefined,
    options.timeframe ?? defaultTimeframe,
    options.anchorTermCode,
  );
  const listingsObj = headingListings(
    course,
    view.latestSubjectCodes,
    subjects,
  );
  const listings = [listingsObj.main, ...listingsObj.also].map((l) => l.label);
  const allTerms =
    view.cumulativeGpaSeries.length > 0
      ? view.cumulativeGpaSeries.map((p) => p.term)
      : view.gpaSeries.length > 0
        ? view.gpaSeries.map((p) => p.term)
        : view.termOptions;
  const summary = summarizeOfferings(allTerms, options.currentYear);
  const gpa =
    scoped.cumulative.kind === "graded"
      ? gpaOf(scoped.cumulative.counts)
      : undefined;
  const totalGraded =
    scoped.cumulative.kind === "graded"
      ? gradedTotal(scoped.cumulative.counts)
      : 0;
  const rangeSpan = scoped.cumulativeRange;
  const range =
    rangeSpan === undefined
      ? undefined
      : rangeSpan.first.code === rangeSpan.last.code
        ? termName(rangeSpan.first)
        : t(coursePageMessages.range, {
            first: termName(rangeSpan.first),
            last: termName(rangeSpan.last),
          });
  const timeframeFallback =
    scoped.fallback?.kind === "retired-course"
      ? t(pm.fallbackLastTaught, { term: termName(scoped.fallback.lastTerm) })
      : undefined;
  const lastTerm =
    view.range?.last ??
    allTerms.reduce<(typeof allTerms)[number] | undefined>(
      (best, term) =>
        best === undefined || term.code > best.code ? term : best,
      undefined,
    );
  const lastTaught = lastTerm === undefined ? undefined : termName(lastTerm);
  const level =
    levelOf(course.number) ??
    (listings[0] !== undefined ? levelOf(listings[0]) : undefined);
  return {
    code: course.code,
    title:
      course.title === "" ? t(coursePageMessages.unknownName) : course.title,
    href: coursePath(course),
    listings,
    grades: scoped.cumulative,
    gpa,
    gpaPlace: gpa === undefined ? undefined : formatGpaPlace(gpa),
    totalGraded,
    range,
    ...(timeframeFallback === undefined ? {} : { timeframeFallback }),
    timeframeAvailability: scoped.availability,
    offering: summary.cadence,
    recentYears: summary.years
      .slice(0, 3)
      .map(({ year, spring, summer, fall }) => ({
        year,
        spring: spring.status === "offered",
        summer: summer.status === "offered",
        fall: fall.status === "offered",
      })),
    gradedPerYear: gradedPerYearOf(entry),
    lastTaught,
    level,
    ...(options.catalogTags === true ? catalogCells(view.designations) : {}),
  };
}

/** Loads up to 20 courses in parallel for the /shortlist comparison view. */
export async function loadShortlistCourses(
  api: Pick<VisitorApi, "coursePage" | "subjects">,
  rawCodes: readonly string[],
  optionsOrYear?: number | ShortlistLoadOptions,
): Promise<readonly ShortlistCourse[]> {
  const options: ShortlistLoadOptions =
    typeof optionsOrYear === "number"
      ? { currentYear: optionsOrYear }
      : (optionsOrYear ?? {});
  const codes = normalizeShortlistCodes(rawCodes);
  if (codes.length === 0) {
    return [];
  }
  const [subjects, pages] = await Promise.all([
    api.subjects(),
    Promise.all(
      codes.map((code) =>
        api.coursePage(
          code,
          { instructorId: undefined, termCode: undefined },
          undefined,
        ),
      ),
    ),
  ]);
  const courses: ShortlistCourse[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    if (page === undefined || seen.has(page.course.course.code)) {
      continue;
    }
    seen.add(page.course.course.code);
    courses.push(toShortlistCourse(page.course, subjects, options));
  }
  return courses;
}
