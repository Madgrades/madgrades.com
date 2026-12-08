import type { APIRoute } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { loadInstructorMarkdown } from "../../features/instructor/instructor-markdown.ts";
import { instructorKey } from "../../features/instructor/instructor-url.ts";
import { markdownResponse } from "../../site/machine-readable/markdown-response.ts";

/**
 * The instructor page as markdown (llms.txt), at `/instructors/<code>.md`;
 * an employee ID moves to the code's.
 */
export const GET: APIRoute = async ({
  params,
  request,
  clientAddress,
  locals,
}) => {
  const key = instructorKey(params.id ?? "");
  return markdownResponse(
    key === undefined
      ? { kind: "not-found" }
      : await loadInstructorMarkdown(
          apiForRequest(request, clientAddress, locals.apiTiming),
          key,
        ),
    "md-url",
  );
};
