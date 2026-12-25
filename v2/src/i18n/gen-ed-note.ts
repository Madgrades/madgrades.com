import {
  type CatalogDesignation,
  genEdAudience,
} from "../domain/course/course-tags.ts";
import { genEdNoteMessages as m } from "./gen-ed-note.messages.ts";
import { t } from "./i18n.ts";

type Designation = Pick<CatalogDesignation, "category" | "value">;

/** One line on which students a category's requirements are for, if any. */
export function genEdCategoryNote(category: string): string | undefined {
  const audience = genEdAudience(category);
  return audience === undefined ? undefined : t(m[audience]);
}

/** The same line for one tag, with what its value alone would mislead on. */
export function genEdNote({
  category,
  value,
}: Designation): string | undefined {
  if (category === "Core GenEd" && value.endsWith("+ Lab")) {
    return t(m.lab);
  }
  if (category === "Breadth" && value.includes(" or ")) {
    return t(m.either);
  }
  return genEdCategoryNote(category);
}

/** The line for a list of courses with these tags, whatever else it asks. */
export function genEdListNote(
  designations: readonly Designation[],
): string | undefined {
  const required = designations.filter(
    ({ category }) => genEdAudience(category) !== undefined,
  );
  const [first] = required;
  if (first === undefined) {
    return undefined;
  }
  if (new Set(required.map((d) => genEdAudience(d.category))).size > 1) {
    return t(m.both);
  }
  const breadth = new Set(
    required.filter((d) => d.category === "Breadth").map((d) => d.value),
  );
  const humanities = breadth.has("Humanities") && !breadth.has("Literature");
  const naturalScience =
    breadth.has("Natural Science") &&
    !(breadth.has("Biological Science") && breadth.has("Physical Science"));
  if (humanities || naturalScience) {
    return t(
      !naturalScience
        ? m.humanities
        : !humanities
          ? m.naturalScience
          : m.humanitiesAndNaturalScience,
    );
  }
  return required.length === 1
    ? genEdNote(first)
    : genEdCategoryNote(first.category);
}
