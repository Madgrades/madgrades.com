import type { APIRoute } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { hashedJsonResponse } from "../../site/hashed-json.ts";
import { subjectNames, subjectNamesFolder } from "../../site/subject-names.ts";

/**
 * The search box's subject abbreviations (src/site/subject-names.ts). The
 * subjects are cached in memory, so most requests make no API call.
 */
export const GET: APIRoute = async ({
  params,
  request,
  clientAddress,
  locals,
}) => {
  const api = apiForRequest(request, clientAddress, locals.apiTiming);
  const file = subjectNames(await api.subjects());
  return hashedJsonResponse(file, subjectNamesFolder, params.hash);
};
