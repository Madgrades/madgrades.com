import type { AstroGlobal } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { labOff } from "../flags/lab-off/lab-off.ts";
import { isFlagOn } from "../../site/flags/flag-evaluation.ts";
import { loadChrome } from "../../site/load-chrome.ts";
import { byCode } from "../../domain/terms/term.ts";
import { termName } from "../../i18n/term-name.ts";
import type { PrerequisitesView } from "../../domain/prerequisites/prerequisites-view.ts";
import { loadPrerequisites } from "./load-prerequisites.ts";
import { loadRequisiteChain, type RequisiteChain } from "./requisite-chain.ts";

/** What the page renders once its route resolves. */
export interface PrerequisitesPageData {
  readonly view: PrerequisitesView;
  readonly chrome: Awaited<ReturnType<typeof loadChrome>>;
  /** Its requisites' requisites, a few levels deep. */
  readonly chain: RequisiteChain;
  /** The terms the small grade charts span, such as Fall 1996 to Spring 2026. */
  readonly gradeRange:
    { readonly first: string; readonly last: string } | undefined;
}

/**
 * Resolves a prerequisites URL for both its route files: a 404 while the
 * `prerequisites` flag is off or the course has no page, a 301 to the
 * current URL, or the page's data.
 */
export async function prerequisitesRoute(
  astro: AstroGlobal,
  segment: string,
  label: string,
): Promise<Response | PrerequisitesPageData> {
  if (!isFlagOn(astro.locals.flags, "prerequisites")) {
    return labOff(astro, "prerequisites");
  }
  const api = apiForRequest(
    astro.request,
    astro.clientAddress,
    astro.locals.apiTiming,
  );
  const [chrome, route, terms] = await Promise.all([
    loadChrome(api),
    loadPrerequisites(api, segment, label, astro.url.search),
    api.terms(),
  ]);
  const first = [...terms.values()].sort(byCode)[0];
  switch (route.kind) {
    case "not-found":
      return astro.rewrite("/404");
    case "moved":
      return astro.redirect(route.location, 301);
    case "ready":
      return {
        view: route.view,
        chrome,
        chain: await loadRequisiteChain(route.view, (code) =>
          api.coursePrerequisites(code),
        ),
        gradeRange:
          first === undefined || chrome.updatedTerm === undefined
            ? undefined
            : { first: termName(first), last: chrome.updatedTerm },
      };
  }
}
