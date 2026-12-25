import type {
  OutlineEntry,
  RequirementStatement,
} from "./requirement-outline.ts";

/** A label that says a number of courses or credits: "Two courses, one each". */
export const quantity =
  /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+) (?:[\w&/-]+ ){0,3}(?:courses?|class(?:es)?|credits?|required|following|options?)\b/i;

/** The words of a sentence that asks, wherever in it they stand. */
export const demand =
  /\b(?:complete|completion|select|choose|take|must|requires?|required|minimum)\b/i;

/** Words that make a sentence's number one for several lists under it. */
const overAreas =
  /\b(?:from|of|in|between)\b.*\b(?:areas?|categor(?:y|ies)|groups?|themes?|disciplines|subsets|applications|lists)\b|\b(?:areas?|categories|groups?) required\b|\beach from\b/i;

/** Words that make it one for what comes next: "one of the following". */
const overNext =
  /\b(?:from|of|in|between)\b.*\b(?:list|below|following|options?|sequences?)\b/i;

const overLists = (sentence: string): boolean =>
  overAreas.test(sentence) || overNext.test(sentence);

/** Names of requirements of their own, never one of the areas above them. */
const ownRequirement = /^(?:capstone|career readiness)\b/i;

/** "ISSUE AREAS" of "ISSUE AREAS: Global": the heading a section is part of. */
const partOf = (raw: string): string | undefined =>
  /^([^a-z]*[A-Z]{2}[^a-z]*): /.exec(raw)?.[1];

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

const withoutEndMark = (sentence: string) => sentence.replace(/[:;]$/, "");

/** The first sentence of the Guide's text, without its bullet or end mark. */
export const firstSentence = (text: string): string =>
  withoutEndMark(
    sentencesOf(text.replace(/^(?:\u2022|\d{1,2}\.)\s*/, ""))[0] ?? "",
  );

/** The first sentence that asks for a number of courses or credits. */
export const firstAsking = (text: string): string | undefined => {
  const sentence = sentencesOf(text).find(asksForNumber);
  return sentence === undefined ? undefined : firstSentence(sentence);
};

/** "Complete one course (see list below)", about lists further down. */
const listBelow =
  /\b(?:see|in the) (?:course )?list below\b|\bfrom the list of courses below\b/i;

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
 * Whether a statement above says how much of the list with these names is
 * needed, sections further down or not. "Group A: complete one course (see
 * list below)" is about "Social Science Group A", and "Advanced Physics
 * Electives, 4-9 credits" about "Advanced Physics Elective Courses".
 */
function countsByName(
  { name, credits, sentence = "" }: RequirementStatement,
  own: string,
): boolean {
  // Without the plural's "s", to match both.
  const about = name?.toLowerCase().replace(/s$/, "");
  if (about === undefined) {
    return false;
  }
  return (
    (credits !== undefined && own.startsWith(about)) ||
    (listBelow.test(sentence) &&
      (credits !== undefined || quantity.test(sentence)) &&
      (own.startsWith(about) || own.endsWith(` ${about}`)))
  );
}

/**
 * Marks the lists a sentence above them already counts: "Complete one course
 * from three different area groups", then Biological, Clinical and so on.
 * "Choose one of the following" counts no list with another name.
 *
 * A sentence that ends a section counts the sections after it, up to a
 * heading the Guide prints in capitals, as it does its own, or one that is
 * part of another: "APPROACHES: 1 course from each area" counts Humanities,
 * and not "ISSUE AREAS: Global" after it.
 */
export function withCounted<
  Section extends {
    readonly raw: string;
    readonly entries: readonly OutlineEntry[];
  },
>(sections: readonly Section[]): readonly Section[] {
  /** Whether a sentence that ended a section counts the sections under it. */
  let over = false;
  /** The section with that sentence, and how the first one under it relates. */
  let ruling = "";
  let kin: "own" | "other" | "none" | undefined;
  const statements: RequirementStatement[] = [];
  return sections.map((section, index) => {
    const heading = section.raw.toLowerCase();
    if (over) {
      const whole = partOf(section.raw);
      const relation =
        whole === undefined ? "none" : whole === ruling ? "own" : "other";
      kin ??= relation;
      over =
        relation === kin &&
        section.raw !== section.raw.toUpperCase() &&
        !ownRequirement.test(section.raw);
    }
    // One with sentences of its own says itself how many, as "Laboratory".
    let counted =
      over &&
      !section.entries.some(
        (entry) => entry.kind === "statement" && entry.asks,
      );
    /** Whether a sentence above counts the next list, if it has no name. */
    let next = false;
    /** What stands after the section's last list, for the sections under it. */
    let after: RequirementStatement[] = [];
    const entries = section.entries.map((entry): OutlineEntry => {
      if (entry.kind === "list") {
        after = [];
        // "One of these options" says nothing of the list after them.
        counted &&= !entry.option && !ownRequirement.test(entry.name ?? "");
        const own = entry.name?.toLowerCase();
        const isNext = next && own === undefined && !entry.option;
        next = false;
        const byName = statements.some(
          (statement) =>
            countsByName(statement, heading) ||
            (own !== undefined && countsByName(statement, own)),
        );
        return { ...entry, counted: counted || isNext || byName };
      }
      if (entry.kind !== "statement") {
        return entry;
      }
      after.push(entry);
      statements.push(entry);
      counted ||= counts(entry, (sentence) => overAreas.test(sentence));
      next ||= counts(entry, (sentence) => overNext.test(sentence));
      return entry;
    });
    const own = heading.replace(/:$/, "");
    const following = sections[index + 1]?.raw.toLowerCase();
    const last = after.at(-1);
    const starts =
      after.some((entry) => counts(entry, overLists)) ||
      (following !== undefined &&
        // "Chronological breadth" is about "Chronological Breadth Courses",
        // and "Limit on courses taught in English" about those courses.
        (following.startsWith(own) ||
          own.endsWith(following) ||
          listBelow.test(last?.sentence ?? "")) &&
        counts(last, () => true));
    if (starts) {
      over = true;
      ruling = section.raw.replace(/:$/, "");
      kin = undefined;
    }
    return { ...section, entries };
  });
}
