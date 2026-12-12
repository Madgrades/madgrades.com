import { designationsParam } from "../../../api/browser/browser-api.ts";
import type { SuggestResult } from "../../../domain/course/course.ts";

/**
 * Whether a `/suggest` request gets catalog designation lists: only when
 * its box asks for them and the visitor has the `catalog-tags` flag on.
 */
export function wantsDesignations(
  params: URLSearchParams,
  flagOn: boolean,
): boolean {
  return flagOn && params.get(designationsParam) === "1";
}

/** The suggestions to answer with: designations only when wanted. */
export function suggestionsWithDesignations(
  result: SuggestResult,
  wanted: boolean,
): SuggestResult {
  return wanted ? result : { ...result, designations: [] };
}
