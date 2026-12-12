import type { AstroGlobal } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { isFlagOn } from "../../site/flags/flag-evaluation.ts";
import { loadChrome } from "../../site/load-chrome.ts";
import type { PrerequisitesView } from "../../domain/prerequisites/prerequisites-view.ts";
import { loadPrerequisites } from "./load-prerequisites.ts";

/** What the page renders once its route resolves. */
export interface PrerequisitesPageData {
  readonly view: PrerequisitesView;
  readonly chrome: Awaited<ReturnType<typeof loadChrome>>;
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
    return astro.rewrite("/404");
  }
  const api = apiForRequest(
    astro.request,
    astro.clientAddress,
    astro.locals.apiTiming,
  );
  const [chrome, route] = await Promise.all([
    loadChrome(api),
    loadPrerequisites(api, segment, label, astro.url.search),
  ]);
  switch (route.kind) {
    case "not-found":
      return astro.rewrite("/404");
    case "moved":
      return astro.redirect(route.location, 301);
    case "ready":
      return { view: route.view, chrome };
  }
}
