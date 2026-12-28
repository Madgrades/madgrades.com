import type {
  GuideCitation,
  GuideRequisites,
} from "../../domain/prerequisites/guide-requisites.ts";
import {
  type CatalogSource,
  type CourseRequisites,
  CourseRequisites_ParseCoverage as Coverage,
} from "../../gen/madgrades/v2/requisites_pb.ts";

/** Where the Guide printed something, or undefined without a PDF to link. */
export function citationFromWire(
  source: CatalogSource | undefined,
): GuideCitation | undefined {
  return source === undefined || source.archiveUrl === ""
    ? undefined
    : {
        academicYear: source.academicYear,
        archiveUrl: source.archiveUrl,
        page: source.page > 0 ? source.page : undefined,
      };
}

/**
 * A course's requisites in the Guide's words. "None. Not open to ..." is
 * stated: only a bare "None" says there are none. Undefined when the API
 * doesn't say, so the page claims nothing.
 */
export function guideRequisitesFromWire(
  wire: CourseRequisites | undefined,
): GuideRequisites | undefined {
  if (wire === undefined || wire.parseCoverage === Coverage.UNSPECIFIED) {
    return undefined;
  }
  if (wire.parseCoverage === Coverage.NOT_IN_CATALOG) {
    return { kind: "not-in-guide" };
  }
  const text = wire.text.trim();
  if (text === "") {
    return undefined;
  }
  const citation = citationFromWire(wire.source);
  return /^none\.?$/i.test(text)
    ? { kind: "none", citation }
    : { kind: "stated", text, citation };
}
