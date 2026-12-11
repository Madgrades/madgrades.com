import {
  instructorsParam,
  pageParam,
  queryString,
  subjectsParam,
} from "../../domain/url/url-params.ts";
import { entityFromPath } from "./explore-query.ts";

/**
 * Maps legacy `/explore`, `/explore/course`, `/explore/subject` and
 * `/explore/instructor` URLs to the course browser or directories,
 * preserving the subject, instructor and page filters and dropping GPA/leaderboard params.
 * Returns undefined for unknown `/explore/<other>` paths.
 */
export function exploreRedirectPath(
  segment: string | undefined,
  params: URLSearchParams,
): string | undefined {
  const entity = entityFromPath(segment);
  if (entity === undefined) {
    return undefined;
  }
  const page = pageParam(params);
  const subjects = subjectsParam(params, "subjects");
  const instructors = instructorsParam(params, "instructors");
  switch (entity) {
    case "course": {
      return `/search${queryString({
        subjects,
        instructors,
        page: page === 1 ? undefined : page,
      })}`;
    }
    case "subject":
      return "/subjects";
    case "instructor":
      return `/instructors${queryString({
        subjects,
        instructors,
        page: page === 1 ? undefined : page,
      })}`;
  }
}
