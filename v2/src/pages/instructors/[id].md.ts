import type { APIRoute } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { loadInstructorMarkdown } from "../../features/instructor/instructor-markdown.ts";
import { markdownResponse } from "../../site/machine-readable/markdown-response.ts";

/** The instructor page as markdown (llms.txt). */
export const GET: APIRoute = async ({
  params,
  request,
  clientAddress,
  locals,
}) =>
  markdownResponse(
    await loadInstructorMarkdown(
      apiForRequest(request, clientAddress, locals.apiTiming),
      params.id ?? "",
    ),
    "md-url",
  );
