import {
  instructorsParam,
  queryString,
  subjectsParam,
} from "../../domain/url/url-params.ts";
import { entityFromPath } from "./explore-query.ts";

/**
 * Maps legacy `/explore`, `/explore/course`, `/explore/subject` and
 * `/explore/instructor` URLs to the course browser or directories,
 * keeping the subject and instructor filters. v2 has no GPA leaderboard, so
 * `sort`, `order` and the minimums go, and so does `page`: every v1 explore
 * list was ranked by a GPA or graded column, so its page 3 is not page 3 of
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
  switch (entity) {
    case "course": {
      return `/search${queryString({ subjects, instructors })}`;
    }
    case "subject":
      return "/subjects";
    case "instructor":
      return `/instructors${queryString({ subjects, instructors })}`;
  }
}
