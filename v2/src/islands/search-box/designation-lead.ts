import {
  type DesignationList,
  type DesignationTexts,
  designationLabel,
} from "../../domain/course/course-tags.ts";

/**
 * Other names people type for a category, as api-v2 knows them
 * (CATEGORY_ALIASES in v2/src/data/search/designations.rs), so "general
 * education", "ls" and "foreign language" name a list as "gened" and
 * "l&s" do.
 */
const categoryAliases: Readonly<Record<string, readonly string[]>> = {
  "Core GenEd": ["gen ed", "gened", "general education"],
  Breadth: ["breadth"],
  Level: ["level"],
  "L&S Credit": ["l&s", "ls", "las", "liberal arts"],
  "Comm QR": ["comm", "communication", "qr", "quantitative reasoning"],
  "Ethnic St": ["ethnic studies", "ethnic"],
  "Frgn Lang": ["language", "foreign language"],
  Honors: ["honors"],
  "Grad 50%": ["grad", "graduate"],
  Workplace: ["workplace"],
};

/** Words as the API splits them: runs of letters or of digits, lowercase. */
function words(text: string): readonly string[] {
  return [...text.toLowerCase().matchAll(/\p{L}+|\p{N}+/gu)].map(
    (match) => match[0],
  );
}

/** Whether every word of the typed query names this one list outright. */
function leads(
  typed: ReadonlySet<string>,
  designation: DesignationList,
  texts: DesignationTexts,
): boolean {
  // A category's names: its aliases, and its own printed words of three or
  // more letters ("core", "gened"), so a lone "ed" or "s" never counts.
  const names = [
    ...(categoryAliases[designation.category] ?? []).map(words),
    ...words(designation.category)
      .filter((word) => word.length >= 3)
      .map((word) => [word]),
  ];
  const named = names.some((name) => name.every((word) => typed.has(word)));
  if (!named) {
    return false;
  }
  const { label, value } = designationLabel(designation, texts);
  const own = new Set([
    ...names.flat(),
    ...words(`${designation.category} ${label} ${value} ${designation.value}`),
  ]);
  return [...typed].every((word) => own.has(word));
}

/**
 * Whether the lists lead the suggestions, above the courses: the query names
 * a list's category ("gen ed", "comm", "breadth") and each of its other
 * words is a whole word of that list, as in "gen ed social", "comm b" or
 * "social science breadth". A value word alone ("social"), a partial word
 * ("gen ed soc") or short letters ("b", "ed") leave the lists after the
 * courses, since they more likely start a course's name.
 */
export function designationsLead(
  query: string,
  designations: readonly DesignationList[],
  texts: DesignationTexts,
): boolean {
  const typed = new Set(words(query));
  return (
    typed.size > 0 &&
    designations.some((designation) => leads(typed, designation, texts))
  );
}
