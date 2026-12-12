import type { MajorSummary } from "../../../domain/program/major.ts";
import type { LetterGroup } from "../../directories/letter-index.ts";

/** Majors A to Z by name, grouped by first letter. */
export function majorLetterGroups(
  majors: readonly MajorSummary[],
): readonly LetterGroup<MajorSummary>[] {
  const sorted = [...majors].sort((a, b) =>
    a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );
  const groups = new Map<string, MajorSummary[]>();
  for (const major of sorted) {
    const letter = major.name.charAt(0).toLocaleUpperCase("en");
    groups.set(letter, [...(groups.get(letter) ?? []), major]);
  }
  return [...groups].map(([letter, items]) => ({ letter, items }));
}
