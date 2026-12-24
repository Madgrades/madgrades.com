import {
  UPTIME_ROBOT_API_KEY,
  UPTIME_ROBOT_MONITOR_ID,
} from "astro:env/server";
import type { VisitorApi } from "../api/server/madgrades-api.ts";
import { newestGradedTerm } from "../domain/terms/newest-graded-term.ts";
import type { Term } from "../domain/terms/term.ts";
import { termPath } from "../domain/terms/term-slug.ts";
import { designationTexts } from "../i18n/designation-label.ts";
import { currentLocale, htmlLang, t, type RenderLocale } from "../i18n/i18n.ts";
import type { Locale } from "../i18n/locale.ts";
import { termName } from "../i18n/term-name.ts";
import type { SearchBoxLabels } from "../islands/search-box/search-box.tsx";
import { searchBoxMessages as m } from "../islands/search-box/search-box.messages.ts";
import { subjectNames } from "./subject-names.ts";
import { currentUptime, type Uptime } from "./uptime.ts";

/** What every page's header and footer need from the API. */
export interface Chrome {
  readonly search: {
    /** Where the box loads subject abbreviations from when it is used. */
    readonly subjectNamesUrl: string;
    readonly labels: SearchBoxLabels;
    readonly locale: Locale;
  };
  readonly updatedTerm: string | undefined;
  readonly updatedTermCode?: number | undefined;
  readonly updatedTermHref?: string | undefined;
  readonly updatedYear?: number | undefined;
  readonly uptime: Uptime;
  /** The server clock, read once per request, for the footer's year. */
  readonly now: Date;
}

const labelsByLocale = new Map<RenderLocale, SearchBoxLabels>();

/**
 * The search box's text, translated here so the island ships no catalog:
 * once per language, since every page carries it.
 */
export function searchBoxLabels(): SearchBoxLabels {
  const locale = currentLocale();
  const labels = labelsByLocale.get(locale) ?? translatedLabels();
  labelsByLocale.set(locale, labels);
  return labels;
}

function translatedLabels(): SearchBoxLabels {
  return {
    label: t(m.label),
    placeholder: t(m.placeholder),
    submit: t(m.submit),
    clear: t(m.clear),
    closeSearch: t(m.closeSearch),
    courses: t(m.courses),
    otherMatches: t(m.otherMatches),
    subjects: t(m.subjects),
    instructors: t(m.instructors),
    designations: t(m.designations),
    majors: t(m.majors),
    designationName: t(m.designationName, {
      category: "{category}",
      value: "{value}",
    }),
    designationTexts: designationTexts(),
    designationLocale: htmlLang(),
    designationOneCourse: t(m.designationOneCourse),
    designationCourses: t(m.designationCourses, { count: "{count}" }),
    noResults: t(m.noResults),
    noResultsHint: t(m.noResultsHint),
    unavailable: t(m.unavailable),
    tryLabel: t(m.tryLabel),
    quickPicks: t(m.quickPicks),
    gradesCount: t(m.gradesCount, { count: "{count}" }),
    everyTerm: t(m.everyTerm),
    fallOnly: t(m.fallOnly),
    springOnly: t(m.springOnly),
    summerOnly: t(m.summerOnly),
    occasionally: t(m.occasionally),
    perYear: t(m.perYear, { count: "{count}" }),
    previewChart: t(m.previewChart),
    oneResult: t(m.oneResult),
    resultsCount: t(m.resultsCount, { count: "{count}" }),
    timeframeAll: t(m.timeframeAll),
    timeframe5y: t(m.timeframe5y),
    timeframe10y: t(m.timeframe10y),
  };
}

/**
 * The most graded courses, which run every fall and spring, so their grades
 * show the newest term with grades without reading every course.
 */
export async function newestGradedTermOf(
  api: Pick<VisitorApi, "terms" | "listCourses" | "courseGrades">,
): Promise<Term | undefined> {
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
    currentUptime(UPTIME_ROBOT_API_KEY, UPTIME_ROBOT_MONITOR_ID, now.getTime()),
  ]);
  return {
    search: {
      subjectNamesUrl: subjectNames(subjects).url,
      labels: searchBoxLabels(),
      locale: htmlLang(),
    },
    updatedTerm: updated === undefined ? undefined : termName(updated),
    updatedTermCode: updated?.code,
    updatedTermHref: updated === undefined ? undefined : termPath(updated),
    updatedYear: updated?.year,
    uptime,
    now,
  };
}
