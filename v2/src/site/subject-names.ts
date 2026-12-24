import type { Subject } from "../domain/course/course.ts";
import { hashedJson, type HashedJson } from "./hashed-json.ts";

/** The route folder of the search box's subject abbreviations. */
export const subjectNamesFolder = "subject-names";

/**
 * Each release's file, made once: every page links it, and the API's cache
 * hands them all the same map.
 */
const files = new WeakMap<ReadonlyMap<string, Subject>, HashedJson>();

/**
 * Subject abbreviations by code, which the search box needs only to label
 * its suggestions, as a file it loads when first used.
 */
export function subjectNames(
  subjects: ReadonlyMap<string, Subject>,
): HashedJson {
  const known = files.get(subjects);
  if (known !== undefined) {
    return known;
  }
  const file = hashedJson(
    subjectNamesFolder,
    Object.fromEntries(
      [...subjects.values()].map((s) => [s.code, s.abbreviation]),
    ),
  );
  files.set(subjects, file);
  return file;
}
