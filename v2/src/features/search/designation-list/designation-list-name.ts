import {
  type DesignationList,
  designationNameParts,
  designationsByCategory,
} from "../../../domain/course/course-tags.ts";
import { designationTexts } from "../../../i18n/designation-label.ts";
import { formatAndList, formatOrList } from "../../../i18n/format.ts";
import { t } from "../../../i18n/i18n.ts";
import { designationListMessages as m } from "./designation-list.messages.ts";

/**
 * A designation named on its own: "Breadth: Humanities", or "Communication
 * B" when its value already says what it is.
 */
export function designationName(
  designation: Pick<DesignationList, "category" | "value">,
): string {
  const name = designationNameParts(designation, designationTexts());
  switch (name.kind) {
    case "value":
      return name.value;
    case "label":
      return name.label;
    case "both":
      return t(m.name, { category: name.label, value: name.value });
  }
}

/** One category's designations as alternatives, a shared label said once. */
function groupName(group: readonly DesignationList[]): string {
  const texts = designationTexts();
  const names = group.map((d) => designationNameParts(d, texts));
  const pairs = names.filter((name) => name.kind === "both");
  const label = pairs[0]?.label;
  // Communication and Quantitative Reasoning share a category but not a
  // label, so each keeps its own.
  return label !== undefined &&
    pairs.length === names.length &&
    pairs.every((name) => name.label === label)
    ? t(m.name, {
        category: label,
        value: formatOrList(pairs.map((name) => name.value)),
      })
    : formatOrList(group.map(designationName));
}

/**
 * Designations named together, as the search combines them: one category's
 * as alternatives ("Breadth: Humanities or Literature"), and the categories
 * as all needed ("and").
 */
export function designationNames(
  designations: readonly DesignationList[],
): string {
  return formatAndList(
    [...designationsByCategory(designations).values()].map(groupName),
  );
}

/** The most tags a heading names; the filter chips under it name them all. */
const maxNamed = 3;

/**
 * A designation list's heading: "Courses tagged Core GenEd: ...", not
 * "courses that count for", which each school or college decides. Past
 * `maxNamed` it still says whether a course has any of them or one of each
 * category.
 */
export function designationListTitle(
  designations: readonly DesignationList[],
): string {
  if (designations.length <= maxNamed) {
    return t(m.title, { designations: designationNames(designations) });
  }
  return designationsByCategory(designations).size === 1
    ? t(m.titleAnyOf)
    : t(m.titleOneOfEach);
}
