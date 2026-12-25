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
 * A way to look up the abbreviation of the subject a major is named for, such
 * as COMP SCI for Computer Sciences, BS: the subjects of exactly its name,
 * else the only one whose name has all its words, as api-v2's search finds
 * majors.
 */
function abbreviationFinder(
  subjects: readonly Subject[],
): (major: MajorSummary) => readonly string[] {
  const split = subjects.map((subject) => {
    const words = wordsOf(subject.name);
    return {
      abbreviation: subject.abbreviation,
      name: words.join(" "),
      words: new Set(words),
    };
  });
  return (major) => {
    const words = wordsOf(major.name.split(/[,:]/)[0] ?? "");
    if (words.length === 0) {
      return [];
    }
    const name = words.join(" ");
    const named = split.filter((subject) => subject.name === name);
    const having =
      named.length > 0
        ? named
        : split.filter((subject) =>
            words.every((word) => subject.words.has(word)),
          );
    return named.length > 0 || having.length === 1
      ? having.map((subject) => subject.abbreviation)
      : [];
  };
}

/**
 * Finds the names students type for a major that its row on /majors doesn't
 * show. Make one finder for a whole list: it splits the subjects' names once,
 * where splitting them for each major took most of the page's render.
 */
export function nicknameFinder(
  subjects: readonly Subject[],
): (major: MajorSummary) => readonly string[] {
  const abbreviationsOf = abbreviationFinder(subjects);
  return (major) =>
    [
      ...abbreviationsOf(major),
      ...(schoolNicknames[major.school] ?? []),
    ].filter((name) => name !== "");
}
