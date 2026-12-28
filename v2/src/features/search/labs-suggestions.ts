import {
  designationsParam,
  majorsParam,
  type LabsGroups,
} from "../../api/browser/browser-api.ts";
import type { SuggestResult } from "../../domain/course/course.ts";

/**
 * The Labs groups a `/suggest` request gets: those its box asks for, which
 * it does only with their flags on (`catalog-tags` for designation lists,
 * `majors` for majors). The answer is cached by URL alone, so it can't
 * depend on the visitor's cookies: an answer emptied for one visitor would
 * reach everyone.
 */
export function wantedGroups(params: URLSearchParams): LabsGroups {
  return {
    designations: params.get(designationsParam) === "1",
    majors: params.get(majorsParam) === "1",
  };
}

/** The suggestions to answer with: each Labs group only when wanted. */
export function suggestionsFor(
  result: SuggestResult,
  wanted: LabsGroups,
): SuggestResult {
  return {
    ...result,
    designations: wanted.designations ? result.designations : [],
    designationsLead: wanted.designations && result.designationsLead === true,
    majors: wanted.majors ? result.majors : undefined,
  };
}
