import { designationsParam } from "../../../api/browser/browser-api.ts";
import type { SuggestResult } from "../../../domain/course/course.ts";

/**
 * Whether a `/suggest` request gets catalog designation lists: when its box
 * asks for them, which it does only with the `catalog-tags` flag on. The
 * answer is cached by URL alone, so it can't depend on the visitor's
 * cookies: an answer emptied for one visitor would reach everyone.
 */
export function wantsDesignations(params: URLSearchParams): boolean {
  return params.get(designationsParam) === "1";
}

/** The suggestions to answer with: designations only when wanted. */
export function suggestionsWithDesignations(
  result: SuggestResult,
  wanted: boolean,
): SuggestResult {
  return wanted ? result : { ...result, designations: [] };
}
