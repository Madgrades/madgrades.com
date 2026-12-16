import { formatAcademicYear } from "../../i18n/format.ts";
import { t } from "../../i18n/i18n.ts";
import { sourceAttributionMessages as m } from "./source-attribution.messages.ts";

/**
 * Labels a Guide PDF link in the page's language, with its academic year and
 * page when known, such as "UW's 2026–27 course catalog, page 811".
 */
export function formatGuideCitation(
  academicYear: string,
  page: number | undefined,
): string {
  const year = formatAcademicYear(academicYear);
  return page === undefined
    ? t(m.guide, { year })
    : t(m.guideWithPage, { year, page: String(page) });
}
