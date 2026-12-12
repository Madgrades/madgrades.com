import {
  instructorsParam,
  queryString,
  subjectsParam,
} from "../../domain/url/url-params.ts";
import { entityFromPath } from "./explore-query.ts";

/**
 * Maps legacy `/explore`, `/explore/course`, `/explore/subject` and
 * `/explore/instructor` URLs to the directories or the course browser,
 * keeping the subject and instructor filters. v1's explore pages were where
 * visitors browsed sorted lists, so a bare `/explore` lands on the sortable
 * subjects list (#782); a course explore with filters lands on search with
 * them. v2 has no GPA leaderboard, so a GPA `sort`, `order` and the
 * minimums go; v1's `gpa_total` sort, by A to F grades, is `students` on
 * the directories. `page` goes too: page 3 of a v1 list is not page 3 of
 * the list it lands on (#757). Returns undefined for unknown
 * `/explore/<other>` paths.
 */
export function exploreRedirectPath(
  segment: string | undefined,
  params: URLSearchParams,
): string | undefined {
  const entity = entityFromPath(segment);
  if (entity === undefined) {
    return undefined;
  }
  const subjects = subjectsParam(params, "subjects");
  const instructors = instructorsParam(params, "instructors");
  const sort = params.get("sort") === "gpa_total" ? "students" : undefined;
  switch (entity) {
    case "course": {
      return subjects.length === 0 && instructors.length === 0
        ? "/subjects"
        : `/search${queryString({ subjects, instructors })}`;
    }
    case "subject":
      return `/subjects${queryString({ sort })}`;
    case "instructor":
      return `/instructors${queryString({ subjects, instructors })}`;
  }
}
