import type { Subject } from "../course/course.ts";
import type { MajorSummary } from "./major.ts";

/** Short names of the schools, as the Guide's text uses them. */
const schoolNicknames: Readonly<Record<string, readonly string[]>> = {
  "College of Agricultural and Life Sciences": ["CALS"],
  "College of Letters & Science": ["L&S", "Letters and Science"],
  "School of Business": ["WSB"],
  "School of Human Ecology": ["SoHE"],
};

const wordsOf = (text: string): readonly string[] =>
  text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * The abbreviation of the subject a major is named for, such as COMP SCI for
 * Computer Sciences, BS: the subjects of exactly its name, else the only one
 * whose name has all its words, as api-v2's search finds majors.
 */
function subjectAbbreviations(
  major: MajorSummary,
  subjects: readonly Subject[],
): readonly string[] {
  const name = wordsOf(major.name.split(/[,:]/)[0] ?? "");
  if (name.length === 0) {
    return [];
  }
  const named = subjects.filter(
    (subject) => wordsOf(subject.name).join(" ") === name.join(" "),
  );
  if (named.length > 0) {
    return named.map((subject) => subject.abbreviation);
  }
  const having = subjects.filter((subject) => {
    const words = new Set(wordsOf(subject.name));
    return name.every((word) => words.has(word));
  });
  return having.length === 1
    ? having.map((subject) => subject.abbreviation)
    : [];
}

/** Names students type for a major that its row on /majors doesn't show. */
export function majorNicknames(
  major: MajorSummary,
  subjects: readonly Subject[],
): readonly string[] {
  return [
    ...subjectAbbreviations(major, subjects),
    ...(schoolNicknames[major.school] ?? []),
  ].filter((name) => name !== "");
}
