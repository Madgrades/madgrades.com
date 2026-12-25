import type { Subject } from "../../../domain/course/course.ts";
import { closingLast } from "../../../domain/program/catalog-notes.ts";
import { nicknameFinder } from "../../../domain/program/major-nicknames.ts";
import type { MajorSummary } from "../../../domain/program/major.ts";
import {
  matchRows,
  prepareRows,
} from "../../../domain/text-match/text-match.ts";
import { searchWords } from "./search-words.ts";

/** Most majors a missing major's page suggests. */
const shown = 6;

/**
 * The majors a missing major's slug may mean, as the filter on /majors finds
 * them, with those that take new students first.
 */
export function similarMajors(
  slug: string,
  majors: readonly MajorSummary[],
  subjects: readonly Subject[],
): readonly MajorSummary[] {
  const words = searchWords(slug);
  if (words === "") {
    return [];
  }
  const matches = matchRows(
    prepareRows(
      majors.map((major) => [major.name, major.school]),
      majors.map(nicknameFinder(subjects)),
    ),
    words,
  );
  return closingLast(
    majors.filter((_, index) => matches[index] !== undefined),
  ).slice(0, shown);
}
