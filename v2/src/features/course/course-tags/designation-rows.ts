import type { MessageDescriptor } from "@lingui/core";
import type { CatalogDesignation } from "../../../domain/course/course-tags.ts";
import { t } from "../../../i18n/i18n.ts";
import { courseTagsMessages as m } from "./course-tags.messages.ts";
import {
  designationGlossMessages,
  designationLabelMessages as labels,
} from "./designation-rows.messages.ts";

/** One labelled row of a course's details, for one Course Designation. */
export interface DesignationRow {
  readonly label: string;
  readonly value: string;
  /** What the catalog says the value means, when it defines it. */
  readonly gloss: string | undefined;
}

// The catalog prints Communication and Quantitative Reasoning under one
// category ("Comm QR"); each reads as its own requirement.
function labelFor({ category, value }: CatalogDesignation): string {
  switch (category) {
    case "Core GenEd":
      return t(labels.genEd);
    case "Breadth":
      return t(labels.breadth);
    case "Level":
      return t(labels.level);
    case "L&S Credit":
      return t(labels.lsCredit);
    case "Comm QR":
      return t(
        value.startsWith("Quantitative")
          ? labels.quantitativeReasoning
          : labels.communication,
      );
    case "Ethnic St":
      return t(labels.ethnicStudies);
    case "Frgn Lang":
      return t(labels.language);
    case "Honors":
      return t(labels.honors);
    case "Grad 50%":
      return t(labels.graduate);
    case "Workplace":
      return t(labels.workplace);
    default:
      return category;
  }
}

const glosses: Readonly<Record<string, MessageDescriptor | undefined>> =
  designationGlossMessages;

/** The row for one printed designation, in the page's language. */
export function designationRow(
  designation: CatalogDesignation,
): DesignationRow {
  const { category, value, someSections } = designation;
  const shown = category === "L&S Credit" ? t(m.lsCredit) : value;
  const gloss = glosses[`${category}|${value}`];
  return {
    label: labelFor(designation),
    value: someSections ? t(m.someSections, { tag: shown }) : shown,
    gloss: gloss === undefined ? undefined : t(gloss),
  };
}
