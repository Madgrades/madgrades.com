import { createHash } from "node:crypto";
import {
  type ArchivedWorkbook,
  ENROLLMENT_REPORT_RAW_URL,
  enrollmentReports,
} from "../../domain/course/enrollment-report-archive.ts";
import { fetchArchived } from "./archive-fetch.ts";

const XLSX =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/**
 * Serves an archived enrollment report workbook
 * (`/sources/enrollment-report/<year>.xlsx`) from madgrades-pdf-archive,
 * like `/sources/pdf`: only the years in `enrollmentReports`, and only when
 * the bytes match the archive manifest's sha256, so a changed file upstream
 * is a 502 rather than a different document. Workbooks are about 30 KB, so
 * it reads the whole file to check it; browsers download a workbook, so it's
 * an attachment, cached for a day like the PDFs.
 */
export async function handleEnrollmentReportRequest(
  year: string | undefined,
  fetchFn: typeof fetch = fetch,
  workbooks: ReadonlyMap<string, ArchivedWorkbook> = enrollmentReports,
): Promise<Response> {
  const workbook = year === undefined ? undefined : workbooks.get(year);
  if (year === undefined || workbook === undefined) {
    return new Response("Not found", { status: 404 });
  }

  let upstream: Response;
  try {
    upstream = await fetchArchived(
      `${ENROLLMENT_REPORT_RAW_URL}${workbook.path}`,
      {},
      fetchFn,
    );
  } catch {
    return new Response("Upstream workbook unavailable", { status: 502 });
  }
  if (!upstream.ok) {
    return new Response("Upstream workbook unavailable", { status: 502 });
  }
  const bytes = await upstream.arrayBuffer();
  const digest = createHash("sha256")
    .update(new Uint8Array(bytes))
    .digest("hex");
  if (digest !== workbook.sha256) {
    return new Response("Upstream workbook changed", { status: 502 });
  }

  return new Response(bytes, {
    status: 200,
    headers: {
      "content-type": XLSX,
      "content-disposition": `attachment; filename="uw-100-largest-courses-${year}.xlsx"`,
      "content-length": String(bytes.byteLength),
      "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff",
    },
  });
}
