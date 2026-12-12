import type { APIRoute } from "astro";
import { handleGuidePdfRequest } from "../../../../api/server/pdf-proxy.ts";

// A saved Guide PDF, such as /sources/catalog/2026-27-spring/courses.pdf,
// opened inline at #page=<N> like the grade reports.
export const GET: APIRoute = ({ params, request }) =>
  handleGuidePdfRequest(params.edition, params.file, request);
