import type { APIRoute } from "astro";
import { handleEnrollmentReportRequest } from "../../../api/server/enrollment-report-proxy.ts";

export const GET: APIRoute = ({ params }) =>
  handleEnrollmentReportRequest(params.year);
