import type { APIRoute } from "astro";
import { handleGuidePdfRequest } from "../../../api/server/guide-pdf-proxy.ts";

export const GET: APIRoute = ({ params, request }) =>
  handleGuidePdfRequest(params.asset, request);
