import { offeringOf } from "../../domain/course/course-cues.ts";
import type { CourseSuggestion } from "../../domain/course/course.ts";
import type {
  CourseCardView,
  SearchView,
} from "../../domain/listing/list-views.ts";

/**
 * The search boxes' course suggestions from a search page: the courses a
 * subject and number names ("chem 103") first, as the search page shows
 * them, then the page's other results, `count` in all.
 */
export function courseSuggestions(
  view: SearchView,
  count: number,
): readonly CourseSuggestion[] {
  return [
    ...view.exactMatches.map((card) => suggestion(card, true)),
    ...view.courses.map((card) => suggestion(card, false)),
  ].slice(0, count);
}

function suggestion(
  card: CourseCardView,
  exactMatch: boolean,
): CourseSuggestion {
  return {
    id: card.id,
    code: card.code,
    number: /(\d+)\s*$/.exec(card.codes[0] ?? "")?.[1] ?? "",
    subjectCodes: [],
    codes: card.codes,
    title: card.title,
    grades: card.cues.grades,
    lastTermLabel: card.cues.lastTerm?.label,
    offering: offeringOf(card.cues.recentTerms),
    gradedPerYear: card.cues.gradedPerYear,
    exactMatch,
  };
}
