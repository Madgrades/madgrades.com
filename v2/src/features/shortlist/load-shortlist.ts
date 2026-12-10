import type {
  CoursePageCourse,
  VisitorApi,
} from "../../api/server/madgrades-api.ts";
import type { Subject } from "../../domain/course/course.ts";
import { levelOf, roughly } from "../../domain/course/course-cues.ts";
import { gpaScalePlace } from "../../domain/grades/gpa-scale.ts";
import { gpaOf, gradedTotal } from "../../domain/grades/grades.ts";
import {
  normalizeShortlistCodes,
  type ShortlistCourse,
} from "../../domain/shortlist/shortlist.ts";
import { coursePath } from "../../domain/url/entity-path.ts";
import { t } from "../../i18n/i18n.ts";
import { termName } from "../../i18n/term-name.ts";
import { gpaScaleMessages } from "../../ui/gpa-scale/gpa-scale.messages.ts";
import { headingListings } from "../course/course-page/course-labels.ts";
import { coursePageMessages } from "../course/course-page/course-page.messages.ts";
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

function toShortlistCourse(
  entry: CoursePageCourse,
  subjects: ReadonlyMap<string, Subject>,
  currentYear?: number,
): ShortlistCourse {
  const { course, view } = entry;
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
  const summary = summarizeOfferings(allTerms, currentYear);
  const gpa =
    view.cumulative.kind === "graded"
      ? gpaOf(view.cumulative.counts)
      : undefined;
  const totalGraded =
    view.cumulative.kind === "graded" ? gradedTotal(view.cumulative.counts) : 0;
  const range =
    view.range === undefined
      ? undefined
      : view.range.first.code === view.range.last.code
        ? termName(view.range.first)
        : t(coursePageMessages.range, {
            first: termName(view.range.first),
            last: termName(view.range.last),
          });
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
    grades: view.cumulative,
    gpa,
    gpaPlace: gpa === undefined ? undefined : formatGpaPlace(gpa),
    totalGraded,
    range,
    offering: summary.cadence,
    recentYears: summary.years.slice(0, 3),
    gradedPerYear: gradedPerYearOf(entry),
    lastTaught,
    level,
  };
}

/** Loads up to 20 courses in parallel for the /shortlist comparison view. */
export async function loadShortlistCourses(
  api: Pick<VisitorApi, "coursePage" | "subjects">,
  rawCodes: readonly string[],
  currentYear?: number,
): Promise<readonly ShortlistCourse[]> {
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
    courses.push(toShortlistCourse(page.course, subjects, currentYear));
  }
  return courses;
}
