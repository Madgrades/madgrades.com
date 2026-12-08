import type { APIRoute } from "astro";
import { apiForRequest } from "../../api/server/site-api.ts";
import { loadCourseMarkdown } from "../../features/course/course-markdown.ts";
import { parseCourseSegment } from "../../features/course/load-course.ts";
import { markdownResponse } from "../../site/machine-readable/markdown-response.ts";

/**
 * The course page as markdown (llms.txt), at `/courses/<code>.md`; a UUID
 * or a retired code moves to the code's.
 */
export const GET: APIRoute = async ({
  params,
  request,
  clientAddress,
  locals,
}) => {
  const parsed = parseCourseSegment(params.id ?? "");
  return markdownResponse(
    parsed.kind === "course"
      ? await loadCourseMarkdown(
          apiForRequest(request, clientAddress, locals.apiTiming),
          parsed.key,
        )
      : { kind: "not-found" },
    "md-url",
  );
};
