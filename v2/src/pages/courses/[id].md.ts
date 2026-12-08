import type { APIRoute } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { loadCourseMarkdown } from "../../features/course/course-markdown.ts";
import { markdownResponse } from "../../site/machine-readable/markdown-response.ts";

/** The course page as markdown (llms.txt). */
export const GET: APIRoute = async ({
  params,
  request,
  clientAddress,
  locals,
}) =>
  markdownResponse(
    await loadCourseMarkdown(
      apiForRequest(request, clientAddress, locals.apiTiming),
      params.id ?? "",
    ),
    "md-url",
  );
