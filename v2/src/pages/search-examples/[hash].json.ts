import type { APIRoute } from "astro";
import {
  searchExamplesFile,
  searchExamplesFolder,
} from "../../features/home/home-hero/search-examples-file.ts";
import { hashedJsonResponse } from "../../site/hashed-json.ts";

/** The home search box's typed examples (search-examples.ts). */
export const GET: APIRoute = ({ params }) =>
  hashedJsonResponse(searchExamplesFile, searchExamplesFolder, params.hash);
