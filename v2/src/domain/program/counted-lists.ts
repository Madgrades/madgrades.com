import type { OutlineEntry } from "./requirement-outline.ts";

/** A label that says a number of courses or credits: "Two courses, one each". */
export const quantity =
  /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+) (?:[\w&/-]+ ){0,3}(?:courses?|class(?:es)?|credits?|required|following|options?)\b/i;

/** The words of a sentence that asks, wherever in it they stand. */
export const demand =
  /\b(?:complete|completion|select|choose|take|must|requires?|required|minimum)\b/i;

/** Words that make a sentence's number one for the lists under it. */
const overLists =
  /\b(?:from|of|in|between)\b.*\b(?:areas?|categor(?:y|ies)|groups?|themes?|disciplines|lists?|below|following|options?|sequences?)\b|\b(?:areas?|categories|groups?) required\b|\beach from\b/i;

/** Its sentences and bullets; the periods of "C.E. 1500" end none. */
const sentencesOf = (text: string): readonly string[] =>
  text.split(/(?<=(?<!\p{Lu})[.;:])\s+(?=[\p{Lu}\u2022\d])|\n/u);

/**
 * Whether a sentence of the Guide's asks for a number of courses or credits:
 * "At minimum, history majors must complete one course from four of...".
 */
export const asksForNumber = (sentence: string): boolean =>
  quantity.test(sentence) && demand.test(sentence);

/** "Global Perspectives:", which names what the sentence after it asks for. */
const nameBefore = /^\p{Lu}[^.;:]{0,60}:$/u;

/**
 * The sentences of the Guide's text that ask for a number, together, each
 * with the name the Guide prints before it.
 */
export const askingWords = (text: string): string =>
  sentencesOf(text)
    .flatMap((sentence, index, all) => {
      const before = all[index - 1] ?? "";
      return !asksForNumber(sentence)
        ? []
        : nameBefore.test(before) && !asksForNumber(before)
          ? [before, sentence]
          : [sentence];
    })
    .join(" ")
    .replace(/:$/, "");

/** The first sentence of the Guide's text, without a bullet or its end mark. */
export const firstSentence = (text: string): string =>
  (sentencesOf(text)[0] ?? "").replace(/^\u2022\s*|[:;]$/g, "");

/** Whether an entry's sentence counts lists: those `test` finds it about. */
const counts = (
  entry: OutlineEntry | undefined,
  test: (sentence: string) => boolean,
): boolean =>
  entry?.kind === "statement" &&
  entry.asks &&
  entry.offers === undefined &&
  sentencesOf(entry.sentence ?? "").some(
    (sentence) => quantity.test(sentence) && test(sentence),
  );

/**
 * Marks the lists a sentence above them already counts: "Complete one course
 * from three different area groups", then Biological, Clinical and so on.
 * Such a sentence can be a section of its own, over the sections after it
 * whose headings the Guide doesn't print in capitals, as it does its own.
 */
export function withCounted<
  Section extends {
    readonly raw: string;
    readonly entries: readonly OutlineEntry[];
  },
>(sections: readonly Section[]): readonly Section[] {
  /** Whether a section of sentences alone counts the sections under it. */
  let over = false;
  return sections.map((section, index) => {
    let counted =
      over &&
      section.raw !== section.raw.toUpperCase() &&
      section.entries.every((entry) => entry.kind !== "statement");
    over = counted;
    const entries = section.entries.map((entry): OutlineEntry => {
      if (entry.kind === "list") {
        // "One of these options" says nothing of the list after them.
        counted &&= !entry.option;
        return { ...entry, counted };
      }
      if (entry.kind === "total") {
        return entry;
      }
      counted ||= counts(entry, (sentence) => overLists.test(sentence));
      return entry;
    });
    if (entries.every((entry) => entry.kind !== "list")) {
      // "Chronological breadth" is about "Chronological Breadth Courses".
      const name = section.raw.replace(/:$/, "").toLowerCase();
      const namesNext =
        sections[index + 1]?.raw.toLowerCase().startsWith(name) === true;
      over =
        counted ||
        (namesNext &&
          counts(
            entries.findLast((entry) => entry.kind === "statement"),
            () => true,
          ));
    }
    return { ...section, entries };
  });
}
