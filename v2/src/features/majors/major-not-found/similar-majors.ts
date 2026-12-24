import type { Subject } from "../../../domain/course/course.ts";
import { majorNicknames } from "../../../domain/program/major-nicknames.ts";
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
      majors.map((major) => majorNicknames(major, subjects)),
    ),
    words,
  );
  const found = majors.filter((_, index) => matches[index] !== undefined);
  const ending = (major: MajorSummary) =>
    major.notes.admissions.kind === "ending";
  return [
    ...found.filter((major) => !ending(major)),
    ...found.filter(ending),
  ].slice(0, shown);
}
