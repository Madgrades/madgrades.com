import { UPTIME_ROBOT_API_KEY } from "astro:env/server";
import type { VisitorApi } from "../api/server/madgrades-api.ts";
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

/** Loads the header's and footer's data; both calls are cached. */
export async function loadChrome(api: VisitorApi): Promise<Chrome> {
  const [subjects, terms, uptime] = await Promise.all([
    api.subjects(),
    api.terms(),
    currentUptime(UPTIME_ROBOT_API_KEY, Date.now()),
  ]);
  const newest = Math.max(...terms.keys());
  return {
    search: {
      subjects: Object.fromEntries(
        [...subjects.values()].map((s) => [s.code, s.abbreviation]),
      ),
      labels: searchBoxLabels(),
    },
    updatedTerm: terms.get(newest)?.label,
    uptime,
  };
}
