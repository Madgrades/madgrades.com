import type { MessageDescriptor } from "@lingui/core";
import {
  type CatalogDesignation,
  type CatalogDesignations,
  designationLabel,
} from "../../../domain/course/course-tags.ts";
import { designationListPath } from "../../../domain/url/entity-path.ts";
import { designationTexts } from "../../../i18n/designation-label.ts";
import { t } from "../../../i18n/i18n.ts";
import { courseTagsMessages as m } from "./course-tags.messages.ts";
import { designationGlossMessages } from "./designation-rows.messages.ts";

/** One labelled row of a course's details, for one Course Designation. */
export interface DesignationRow {
  readonly label: string;
  readonly value: string;
  /** What the catalog says the value means, when it defines it. */
  readonly gloss: string | undefined;
  /** The list of every course with the designation, when the API names it. */
  readonly href: string | undefined;
}

const glosses: Readonly<Record<string, MessageDescriptor | undefined>> =
  designationGlossMessages;

/**
 * The catalog edition the notes come from, and the pages of its PDF that
 * define the designations. Another edition shows no notes until they are
 * checked against it. A mid-year update PDF of the same edition is assumed
 * to keep the definitions on the same pages.
 */
export const glossSource = {
  academicYear: "2026-27",
  firstPage: 4,
  lastPage: 6,
} as const;

/** Whether a line's notes can be shown: it is from the notes' edition. */
export function hasGlosses(line: CatalogDesignations): boolean {
  return line.academicYear === glossSource.academicYear;
}

/** The rows of a course's designations, in printed order. */
export function designationRows(
  line: CatalogDesignations,
): readonly DesignationRow[] {
  const withGlosses = hasGlosses(line);
  return line.designations.map((designation) => {
    const row = designationRow(designation);
    return withGlosses ? row : { ...row, gloss: undefined };
  });
}

/** The row for one printed designation, in the page's language. */
export function designationRow(
  designation: CatalogDesignation,
): DesignationRow {
  const { category, value, someSections, slug } = designation;
  const { label, value: shown } = designationLabel(
    designation,
    designationTexts(),
  );
  const gloss = glosses[`${category}|${value}`];
  return {
    label,
    value: someSections ? t(m.someSections, { tag: shown }) : shown,
    gloss: gloss === undefined ? undefined : t(gloss),
    href: slug === undefined ? undefined : designationListPath(slug),
  };
}
