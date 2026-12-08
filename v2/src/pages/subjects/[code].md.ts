import type { APIRoute } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { loadSubjectMarkdown } from "../../features/subject/subject-markdown.ts";
import { markdownResponse } from "../../site/machine-readable/markdown-response.ts";

/** The subject page as markdown (llms.txt). */
export const GET: APIRoute = async ({
  params,
  request,
  clientAddress,
  locals,
}) =>
  markdownResponse(
    await loadSubjectMarkdown(
      apiForRequest(request, clientAddress, locals.apiTiming),
      params.code ?? "",
    ),
    "md-url",
  );
