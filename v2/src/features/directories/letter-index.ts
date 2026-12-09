/** The 26 Latin uppercase letters for A to Z directory navigation. */
export const alphabet = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "O",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "X",
  "Y",
  "Z",
] as const;

export type Letter = (typeof alphabet)[number];

/** One A to Z section in a directory. */
export interface LetterGroup<T> {
  readonly letter: string;
  readonly items: readonly T[];
}

/** Parses a single A to Z letter query param, or undefined. */
export function letterParam(
  params: URLSearchParams,
  name = "letter",
): Letter | undefined {
  const value = (params.get(name) ?? "").trim().toUpperCase();
  return alphabet.find((letter) => letter === value);
}

/** Leading uppercase letter for grouping, or "#" for non-letters. */
export function initialLetter(name: string): string {
  const first = name
    .trim()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .charAt(0)
    .toUpperCase();
  return /^[A-Z]$/.test(first) ? first : "#";
}

/** Sorts items A to Z by `name` with `Intl.Collator` and groups by initial letter. */
export function groupByLetter<T extends { readonly name: string }>(
  items: readonly T[],
  locale: string,
): readonly LetterGroup<T>[] {
  const collator = new Intl.Collator(locale, { sensitivity: "base" });
  const sorted = [...items].sort((a, b) => collator.compare(a.name, b.name));
  const map = new Map<string, T[]>();
  for (const item of sorted) {
    const letter = initialLetter(item.name);
    const list = map.get(letter) ?? [];
    list.push(item);
    map.set(letter, list);
  }
  return [...map.entries()].map(([letter, list]) => ({ letter, items: list }));
}
