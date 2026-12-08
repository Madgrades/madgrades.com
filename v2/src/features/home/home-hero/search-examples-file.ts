import { hashedJson } from "../../../site/hashed-json.ts";
import { searchExamples } from "./search-examples.ts";

/** The route folder of the examples file. */
export const searchExamplesFolder = "search-examples";

/**
 * The examples as a file the home search box loads once it hydrates, so the
 * page doesn't carry the list. Kept apart from search-examples.ts, which the
 * Node-only check script also reads.
 */
export const searchExamplesFile = hashedJson(
  searchExamplesFolder,
  searchExamples,
);
