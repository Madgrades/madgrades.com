import type { MessageDescriptor } from "@lingui/core";
import {
  type DesignationList,
  type GenEdAudience,
  genEdAudience,
} from "../../../domain/course/course-tags.ts";
import { t } from "../../../i18n/i18n.ts";
import {
  tagCategoryNameMessages,
  tagFillerMessage,
  tagNameMessages,
} from "./tag-names.messages.ts";

/** The tags a search's words name. */
export type NamedTags =
  | { readonly kind: "none" }
  /** One requirement: each tag with that name is a choice of its own. */
  | { readonly kind: "one"; readonly tags: readonly DesignationList[] }
  /** Several at once: each set is the tags a course should have together. */
  | {
      readonly kind: "several";
      readonly sets: readonly (readonly DesignationList[])[];
    };

/** What one name in the words can mean, as category or category|value keys. */
type Meaning =
  | { readonly kind: "filler" }
  | { readonly kind: "category"; readonly key: string }
  | { readonly kind: "tags"; readonly keys: readonly string[] };

/** Words as names are compared: lowercase, no accents, words only. */
function plain(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("&", " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** A message's names, in the page's language and in English. */
function namesOf(message: MessageDescriptor): readonly string[] {
  return `${t(message)},${message.message ?? ""}`
    .split(/[,，、]/)
    .map(plain)
    .filter((name) => name !== "");
}

/** Every name in the page's language, the longest first. */
function meanings(): readonly (readonly [string, Meaning])[] {
  const byName = new Map<string, Meaning>();
  for (const name of namesOf(tagFillerMessage)) {
    byName.set(name, { kind: "filler" });
  }
  for (const [key, message] of Object.entries(tagCategoryNameMessages)) {
    for (const name of namesOf(message)) {
      byName.set(name, { kind: "category", key });
    }
  }
  for (const [key, message] of Object.entries(tagNameMessages)) {
    for (const name of new Set(namesOf(message))) {
      const known = byName.get(name);
      byName.set(name, {
        kind: "tags",
        keys: known?.kind === "tags" ? [...known.keys, key] : [key],
      });
    }
  }
  return [...byName].sort(([a], [b]) => b.length - a.length);
}

/**
 * The names `words` is made of, or undefined when some of it is no name.
 * Chinese has no spaces between names; a Latin name ends where its word does.
 */
function readNames(words: string): readonly Meaning[] | undefined {
  const known = meanings();
  const found: Meaning[] = [];
  let rest = words;
  while (rest !== "") {
    const next = known.find(
      ([name]) =>
        rest.startsWith(name) &&
        !(/[a-z0-9]$/.test(name) && /^[a-z0-9]/.test(rest.slice(name.length))),
    );
    if (next === undefined) {
      return undefined;
    }
    found.push(next[1]);
    rest = rest.slice(next[0].length).trimStart();
  }
  return found;
}

/** Whether nothing but letters on their own is left beside filler, as in "easy a". */
export function namesNoTag(query: string): boolean {
  const filler = new Set(namesOf(tagFillerMessage));
  return plain(query)
    .split(" ")
    .every((word) => /^[a-z]$/.test(word) || filler.has(word));
}

/**
 * The tags `query` names when it is made of their names alone, as "comm b
 * humanities" and "族裔研究" are; a word that is no name means it searches
 * for courses. `all` is every tag.
 */
export function namedTags(
  query: string,
  all: readonly DesignationList[],
): NamedTags {
  const read = readNames(plain(query)) ?? [];
  const categories = new Set(
    read.flatMap((m) => (m.kind === "category" ? [m.key] : [])),
  );
  const named = read
    .flatMap((m) => (m.kind === "tags" ? [m.keys] : []))
    .map((keys) => all.filter((d) => keys.includes(`${d.category}|${d.value}`)))
    .filter((tags) => tags.length > 0);
  if (named.length === 0) {
    const tags = all.filter((d) => categories.has(d.category));
    return tags.length === 0 ? { kind: "none" } : { kind: "one", tags };
  }
  // "gen ed humanities" is the Core GenEd one; "gen ed comm b", an older tag
  // under the older name, stays.
  const groups = named.map((tags) => {
    const within = tags.filter((d) => categories.has(d.category));
    return within.length > 0 ? within : tags;
  });
  const [first, ...others] = [
    ...new Map(groups.map((tags) => [tags.map((d) => d.slug).join(), tags])),
  ].map(([, tags]) => tags);
  if (first === undefined) {
    return { kind: "none" };
  }
  return others.length === 0
    ? { kind: "one", tags: first }
    : { kind: "several", sets: together([first, ...others]) };
}

const audiences: readonly GenEdAudience[] = [
  "earlierOrDegree",
  "summer2026OrLater",
];

/**
 * One tag of each group, together: the tags of one set of requirements,
 * since "humanities" names a tag in both and a student follows one of them.
 */
function together(
  groups: readonly (readonly DesignationList[])[],
): readonly (readonly DesignationList[])[] {
  const sets = audiences.flatMap((audience) => {
    const set = groups.flatMap((tags) =>
      tags.filter((d) => (genEdAudience(d.category) ?? audience) === audience),
    );
    const complete = groups.every((tags) => tags.some((d) => set.includes(d)));
    return complete ? [set] : [];
  });
  // Tags of both sets of requirements, such as Civics and Ethnic Studies.
  const unique = new Map(
    (sets.length > 0 ? sets : [groups.flat()]).map((set) => [
      set.map((d) => d.slug).join(),
      set,
    ]),
  );
  return [...unique.values()];
}
