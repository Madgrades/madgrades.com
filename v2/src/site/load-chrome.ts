import { UPTIME_ROBOT_API_KEY } from "astro:env/server";
import type { VisitorApi } from "../api/server/madgrades-api.ts";
import { newestGradedTerm } from "../domain/terms/newest-graded-term.ts";
import type { Term } from "../domain/terms/term.ts";
import { t } from "../i18n/i18n.ts";
import { termName } from "../i18n/term-name.ts";
import type { SearchBoxLabels } from "../islands/search-box/search-box.tsx";
import { courseCuesMessages as cm } from "../ui/course-cues/course-cues.messages.ts";
import { searchBoxMessages as m } from "../islands/search-box/search-box.messages.ts";
import { subjectNames } from "./subject-names.ts";
import { currentUptime, type Uptime } from "./uptime.ts";

/** What every page's header and footer need from the API. */
export interface Chrome {
  readonly search: {
    /** Where the box loads subject abbreviations from when it is used. */
    readonly subjectNamesUrl: string;
    readonly labels: SearchBoxLabels;
  };
  readonly updatedTerm: string | undefined;
  readonly uptime: Uptime;
  /** The server clock, read once per request, for the footer's year. */
  readonly now: Date;
}

/** The search box's text, translated here so the island ships no catalog. */
export function searchBoxLabels(): SearchBoxLabels {
  return {
    label: t(m.label),
    placeholder: t(m.placeholder),
    submit: t(m.submit),
    clear: t(m.clear),
    closeSearch: t(m.closeSearch),
    // The island fills in the level; Lingui keeps the placeholder as written.
    level: t(cm.level, { level: "{level}" }),
    courses: t(m.courses),
    otherMatches: t(m.otherMatches),
    subjects: t(m.subjects),
    instructors: t(m.instructors),
    noResults: t(m.noResults),
    noResultsHint: t(m.noResultsHint),
    unavailable: t(m.unavailable),
    fullCourseDetails: t(m.fullCourseDetails),
    quickPicks: t(m.quickPicks),
    gradesCount: t(m.gradesCount, { count: "{count}" }),
    everyTerm: t(m.everyTerm),
    fallOnly: t(m.fallOnly),
    springOnly: t(m.springOnly),
    summerOnly: t(m.summerOnly),
    occasionally: t(m.occasionally),
    perYear: t(m.perYear, { count: "{count}" }),
    previewChart: t(m.previewChart),
  };
}

/**
 * The most graded courses, which run every fall and spring, so their grades
 * show the newest term with grades without reading every course.
 */
async function newestGradedTermOf(api: VisitorApi): Promise<Term | undefined> {
  const [terms, top] = await Promise.all([
    api.terms(),
    api.listCourses({
      filter: "",
      orderBy: "graded desc",
      offset: 0,
      pageSize: 3,
    }),
  ]);
  const grades = await Promise.all(
    top.items.map((c) => api.courseGrades(c.id)),
  );
  return newestGradedTerm(terms, grades);
}

/** Loads the header's and footer's data; the API calls are cached. */
export async function loadChrome(api: VisitorApi): Promise<Chrome> {
  const now = new Date();
  const [subjects, updated, uptime] = await Promise.all([
    api.subjects(),
    newestGradedTermOf(api),
    currentUptime(UPTIME_ROBOT_API_KEY, now.getTime()),
  ]);
  return {
    search: {
      subjectNamesUrl: subjectNames(subjects).url,
      labels: searchBoxLabels(),
    },
    updatedTerm: updated === undefined ? undefined : termName(updated),
    uptime,
    now,
  };
}
