import type { APIRoute } from "astro";
import { handleDirPdfRequest } from "../../../api/server/pdf-proxy.ts";

export const GET: APIRoute = ({ params, request }) =>
  handleDirPdfRequest(params.term, request);
