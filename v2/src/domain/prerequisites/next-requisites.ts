import {
  requisiteListings,
  type PrerequisitesView,
} from "./prerequisites-view.ts";

/** One of a course's requisites, with its own requisites as the Guide prints them. */
export interface NextRequisite {
  readonly listing: string;
  readonly course: { readonly code: string; readonly title: string };
  /** Whether it has a requisites page to link to. */
  readonly hasPage: boolean;
  /** Unset when the API didn't send it. */
  readonly text: string | undefined;
}

export interface NextRequisites {
  readonly rows: readonly NextRequisite[];
  /** Listings we have no requisites for. */
  readonly missing: readonly string[];
}

/**
 * What each course a view's requisites name itself requires, in the Guide's
 * order: each course once, under its first listing, without the page's own
 * course, which some requisites name.
 */
export function nextRequisites(view: PrerequisitesView): NextRequisites {
  const seen = new Set([view.course.code]);
  const rows: NextRequisite[] = [];
  const missing: string[] = [];
  for (const listing of requisiteListings(view)) {
    const card = view.cards.get(listing);
    const course = card?.course;
    if (course === undefined) {
      missing.push(listing);
      continue;
    }
    if (seen.has(course.code)) {
      continue;
    }
    seen.add(course.code);
    const text = card?.requisitesText;
    if (text === undefined && card?.hasPage !== true) {
      missing.push(listing);
    } else {
      rows.push({ listing, course, hasPage: card?.hasPage === true, text });
    }
  }
  return { rows, missing };
}
