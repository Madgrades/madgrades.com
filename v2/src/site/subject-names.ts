import type { Subject } from "../domain/course/course.ts";
import { hashedJson, type HashedJson } from "./hashed-json.ts";

/** The route folder of the search box's subject abbreviations. */
export const subjectNamesFolder = "subject-names";

/**
 * Subject abbreviations by code, which the search box needs only to label
 * its suggestions, as a file it loads when first used.
 */
export function subjectNames(
  subjects: ReadonlyMap<string, Subject>,
): HashedJson {
  return hashedJson(
    subjectNamesFolder,
    Object.fromEntries(
      [...subjects.values()].map((s) => [s.code, s.abbreviation]),
    ),
  );
}
