import type { APIRoute } from "astro";
import { handlePdfSourceRequest } from "../../../api/server/pdf-proxy.ts";

export const GET: APIRoute = ({ params, request }) =>
  handlePdfSourceRequest(params.term, request);
