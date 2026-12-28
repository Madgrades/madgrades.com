import type { MessageDescriptor } from "@lingui/core";
import {
  type DesignationList,
  designationLabel,
  designationsByCategory,
  isOffered,
} from "../../../domain/course/course-tags.ts";
import { designationTexts } from "../../../i18n/designation-label.ts";
import { genEdCategoryNote } from "../../../i18n/gen-ed-note.ts";
import { t } from "../../../i18n/i18n.ts";
import {
  catalogTagGroupGlosses,
  searchFiltersMessages as m,
} from "./search-filters.messages.ts";

/** One catalog designation as a filter's checkbox. */
export interface DesignationOption {
  /** The value as a course page's row shows it, such as "Humanities". */
  readonly label: string;
  /** The API's slug, the `designation` parameter's value. */
  readonly value: string;
  readonly selected: boolean;
}

/**
 * The designations of one catalog category, such as Breadth, as a
 * collapsible group of checkboxes: any checked one matches.
 */
export interface DesignationGroup {
  /** The category as the catalog prints it, such as "Breadth". */
  readonly category: string;
  /** Its plain name, such as "Language" for Frgn Lang. */
  readonly label: string;
  /** One line on who it is for or, when its name isn't obvious, what it is. */
  readonly gloss: string | undefined;
  readonly options: readonly DesignationOption[];
  /** How many of its boxes are checked. */
  readonly selected: number;
}

// The requirements first, then what describes a course, then the rest.
const categoryOrder: readonly string[] = [
  "Core GenEd",
  "Comm QR",
  "Ethnic St",
  "Breadth",
  "Level",
  "L&S Credit",
  "Frgn Lang",
  "Honors",
  "Workplace",
  "Grad 50%",
];

// Values with a natural order; the others keep the API's, the most courses
// first.
const valueOrders: Readonly<Record<string, readonly string[] | undefined>> = {
  Level: ["Elementary", "Intermediate", "Advanced"],
};
const alphabetical = new Set(["Comm QR", "Frgn Lang"]);

const glosses: Readonly<Record<string, MessageDescriptor | undefined>> =
  catalogTagGroupGlosses;

function rank(category: string): number {
  const index = categoryOrder.indexOf(category);
  return index === -1 ? categoryOrder.length : index;
}

function ordered(
  category: string,
  designations: readonly DesignationList[],
): readonly DesignationList[] {
  const order = valueOrders[category];
  if (order !== undefined) {
    const at = (d: DesignationList) => {
      const index = order.indexOf(d.value);
      return index === -1 ? order.length : index;
    };
    return [...designations].sort((a, b) => at(a) - at(b));
  }
  if (alphabetical.has(category)) {
    return [...designations].sort((a, b) => a.value.localeCompare(b.value));
  }
  return designations;
}

/**
 * Every catalog designation as the filter's groups, one per category, with
 * the `selected` slugs checked, without those not worth picking by
 * (`isOffered`). Categories the site doesn't know come last,
 * by their printed names.
 */
export function designationGroups(
  all: readonly DesignationList[],
  selected: readonly string[],
): readonly DesignationGroup[] {
  const texts = designationTexts();
  const checked = new Set(selected);
  const byCategory = designationsByCategory(all.filter(isOffered));
  return [...byCategory]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([category, designations]) => {
      const options = ordered(category, designations).map((designation) => ({
        label: designationLabel(designation, texts).value,
        value: designation.slug,
        selected: checked.has(designation.slug),
      }));
      const gloss = glosses[category];
      return {
        category,
        label:
          category === "Comm QR"
            ? t(m.commQrGroup)
            : designationLabel({ category, value: "" }, texts).label,
        gloss:
          genEdCategoryNote(category) ??
          (gloss === undefined ? undefined : t(gloss)),
        options,
        selected: options.filter((option) => option.selected).length,
      };
    });
}
