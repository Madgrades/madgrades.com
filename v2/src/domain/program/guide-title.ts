import type { MajorCourse } from "./major.ts";

/** Words that say what kind of course it is, not what it is about. */
const kindWords = new Set(
  "a an and at for from in into of on or the to with introduction intro introductory special selected topics topic advanced adv elementary elem intermediate general gen studies study st seminar colloquium i ii iii 1 2 3".split(
    " ",
  ),
);

/** A course that is about whatever its section is: its title says nothing. */
const openTitle = /\b(?:topics?|directed|independent|research problems)\b/i;

/** The Guide's title without what it adds in brackets at the end. */
const withoutBracket = (title: string): string =>
  title.replace(/\s*\([^)]*\)?\s*$/, "");

/** `Cog Neurosci&Aging` or `FoodThought` as words, in lower case. */
const wordsOf = (title: string): readonly string[] =>
  title
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? [];

/** Whether one word can be the other's short form, or share its stem. */
function alike(a: string, b: string): boolean {
  const end = Math.min(a.length, b.length);
  let same = 0;
  while (same < end && a[same] === b[same]) {
    same++;
  }
  return a === b || same >= 4 || (same >= 3 && same === end);
}

/**
 * What a title is about. The subject's own name doesn't tell its courses
 * apart, `psychology` in PSYCH, unless nothing else is left.
 */
function topicWords(title: string, listing: string): readonly string[] {
  const subject = (listing.match(/[A-Z&]{3,}/g) ?? []).map((word) =>
    word.toLowerCase(),
  );
  const words = wordsOf(title).filter((word) => !kindWords.has(word));
  const own = words.filter(
    (word) => !subject.some((name) => word.startsWith(name)),
  );
  return own.length > 0 ? own : words;
}

/**
 * Whether the Guide means another course than the one Madgrades has under
 * the number, which a department has given to a new course: PSYCH 507 is
 * Introduction to Clinical Psychology and was Psychology of Personality.
 * It is only when the catalog isn't known to describe ours, and the Guide's
 * title shares no word, stem or short form with any title ours has had.
 */
export function isOtherCourse(
  listing: string,
  guideTitle: string,
  card: MajorCourse,
): boolean {
  const titles = card.course === undefined ? [] : card.titles;
  const guide = topicWords(withoutBracket(guideTitle), listing);
  return (
    !card.inCatalog &&
    guide.length > 0 &&
    titles.length > 0 &&
    titles.every((title) => {
      const ours = topicWords(title, listing);
      return (
        ours.length > 0 &&
        !openTitle.test(title) &&
        !guide.some((word) => ours.some((other) => alike(word, other)))
      );
    })
  );
}

/** Text the Guide's table ran into a title, or the title's web address. */
const scrambled = /https?:|\b(?:may be|be taken|does not|will be)\b/i;

/**
 * The title to show: the Guide's, whose brackets a rule may depend on
 * (`The Historian's Craft (Cold War on Ice: 1972)`), or ours when the Guide's
 * is missing or was read wrong.
 */
export const shownTitle = (guideTitle: string, ours: string): string =>
  ours !== "" &&
  (guideTitle === "" || scrambled.test(withoutBracket(guideTitle)))
    ? ours
    : guideTitle;

/** What the Guide adds in brackets after courses taken together. */
export const pairNote = (
  guideTitle: string,
  ours: readonly string[],
): string | undefined => {
  const bracket = /\(([^()]*)\)\s*$/.exec(guideTitle)?.[1];
  return bracket === undefined ||
    ours.some((title) => title.endsWith(`(${bracket})`))
    ? undefined
    : bracket;
};
