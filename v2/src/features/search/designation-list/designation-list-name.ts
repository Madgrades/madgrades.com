import type { DesignationList } from "../../../domain/course/course-tags.ts";
import { formatList } from "../../../i18n/format.ts";
import { t } from "../../../i18n/i18n.ts";
import { designationListMessages as m } from "./designation-list.messages.ts";

/** A designation as the catalog prints it: "Core GenEd: Social & Behavioral Science". */
export function designationName({ category, value }: DesignationList): string {
  return t(m.name, { category, value });
}

/** A designation list's heading: "Courses that count for Core GenEd: ...". */
export function designationListTitle(
  designations: readonly DesignationList[],
): string {
  return t(m.title, {
    designations: formatList(designations.map(designationName)),
  });
}
