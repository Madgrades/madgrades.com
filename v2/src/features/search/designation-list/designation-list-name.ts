import {
  type DesignationList,
  designationLabel,
} from "../../../domain/course/course-tags.ts";
import { designationTexts } from "../../../i18n/designation-label.ts";
import { formatAndList, formatOrList } from "../../../i18n/format.ts";
import { t } from "../../../i18n/i18n.ts";
import { designationListMessages as m } from "./designation-list.messages.ts";

/**
 * A designation by the plain label its row on the course page uses:
 * "Gen Ed: Social & Behavioral Science" for Core GenEd.
 */
export function designationName(
  designation: Pick<DesignationList, "category" | "value">,
): string {
  const { label, value } = designationLabel(designation, designationTexts());
  return t(m.name, { category: label, value });
}

/**
 * A designation list's heading: "Courses that count for Gen Ed: ...". A
 * course needs one of each category's designations, so one category's read
 * as alternatives ("Breadth: Humanities or Literature") and the categories
 * as all needed ("and").
 */
export function designationListTitle(
  designations: readonly DesignationList[],
): string {
  const texts = designationTexts();
  const byCategory = new Map<string, DesignationList[]>();
  for (const designation of designations) {
    const group = byCategory.get(designation.category);
    if (group === undefined) {
      byCategory.set(designation.category, [designation]);
    } else {
      group.push(designation);
    }
  }
  const names = [...byCategory.values()].map((group) => {
    const labelled = group.map((d) => designationLabel(d, texts));
    const label = labelled[0]?.label;
    // Communication and Quantitative Reasoning share a category but not a
    // label, so each keeps its own.
    return labelled.every((l) => l.label === label) && label !== undefined
      ? t(m.name, {
          category: label,
          value: formatOrList(labelled.map((l) => l.value)),
        })
      : formatOrList(group.map(designationName));
  });
  return t(m.title, { designations: formatAndList(names) });
}
