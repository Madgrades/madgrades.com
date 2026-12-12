import {
  type DesignationList,
  designationLabel,
} from "../../../domain/course/course-tags.ts";
import { designationTexts } from "../../../i18n/designation-label.ts";
import { formatList } from "../../../i18n/format.ts";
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

/** A designation list's heading: "Courses that count for Gen Ed: ...". */
export function designationListTitle(
  designations: readonly DesignationList[],
): string {
  return t(m.title, {
    designations: formatList(designations.map(designationName)),
  });
}
