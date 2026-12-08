import { UPTIME_ROBOT_API_KEY } from "astro:env/server";
import type { VisitorApi } from "../api/server/madgrades-api.ts";
import type { CourseGrades } from "../domain/course/course.ts";
import type { Term } from "../domain/terms/term.ts";
import { t } from "../i18n/i18n.ts";
import type { SearchBoxLabels } from "../islands/search-box/search-box.tsx";
import { searchBoxMessages as m } from "../islands/search-box/search-box.messages.ts";
import { currentUptime, type Uptime } from "./uptime.ts";

/** What every page's header and footer need from the API. */
export interface Chrome {
  readonly search: {
    readonly subjects: Readonly<Record<string, string>>;
    readonly labels: SearchBoxLabels;
  };
  readonly updatedTerm: string | undefined;
  readonly uptime: Uptime;
}

/** The search box's text, translated here so the island ships no catalog. */
export function searchBoxLabels(): SearchBoxLabels {
  return {
    label: t(m.label),
    placeholder: t(m.placeholder),
    submit: t(m.submit),
    noResults: t(m.noResults),
    noResultsHint: t(m.noResultsHint),
    unavailable: t(m.unavailable),
  };
}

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
  const [subjects, updated, uptime] = await Promise.all([
    api.subjects(),
    newestGradedTermOf(api),
    currentUptime(UPTIME_ROBOT_API_KEY, Date.now()),
  ]);
  return {
    search: {
      subjects: Object.fromEntries(
        [...subjects.values()].map((s) => [s.code, s.abbreviation]),
      ),
      labels: searchBoxLabels(),
    },
    updatedTerm: updated?.label,
    uptime,
  };
}
