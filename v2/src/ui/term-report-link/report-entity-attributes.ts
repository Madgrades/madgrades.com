import type { TermReportEntity } from "../../domain/course/data-issue-report.ts";

/** The page's report entity as attributes for an element around its report links. */
export function reportEntityAttributes(
  entity: TermReportEntity,
): Record<string, string> {
  return {
    "data-report-name": entity.entityName,
    "data-report-code": entity.entityCode,
    "data-report-path": entity.pagePath,
  };
}

/** The report entity on the nearest element around `element` that has one. */
export function reportEntityFrom(
  element: Element,
): TermReportEntity | undefined {
  const holder = element.closest<HTMLElement>("[data-report-code]");
  const { reportName, reportCode, reportPath } = holder?.dataset ?? {};
  return reportName === undefined ||
    reportCode === undefined ||
    reportPath === undefined
    ? undefined
    : { entityName: reportName, entityCode: reportCode, pagePath: reportPath };
}
