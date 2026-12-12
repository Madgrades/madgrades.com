import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { handleEnrollmentReportRequest } from "./enrollment-report-proxy.ts";

const path = "dapir/top-100/2025-26/2025-26_100_Largest_Courses.xlsx";
const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
const workbooks = new Map([
  [
    "2025-26",
    { path, sha256: createHash("sha256").update(bytes).digest("hex") },
  ],
]);

function fetchReturning(
  body: Uint8Array<ArrayBuffer>,
  seen: string[] = [],
): typeof fetch {
  return (input) => {
    seen.push(
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url,
    );
    return Promise.resolve(new Response(new Blob([body]), { status: 200 }));
  };
}

describe("handleEnrollmentReportRequest", () => {
  it("serves only the listed years", async () => {
    const seen: string[] = [];
    for (const year of [
      "2030-31",
      "../../etc/passwd",
      "2025-26.xlsx",
      undefined,
    ]) {
      const response = await handleEnrollmentReportRequest(
        year,
        fetchReturning(bytes, seen),
        workbooks,
      );
      expect(response.status).toBe(404);
    }
    expect(seen).toEqual([]);
  });

  it("serves a workbook whose bytes match its sha256, as a download cached a day", async () => {
    const seen: string[] = [];
    const response = await handleEnrollmentReportRequest(
      "2025-26",
      fetchReturning(bytes, seen),
      workbooks,
    );
    expect(seen).toEqual([
      `https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/${path}`,
    ]);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="uw-100-largest-courses-2025-26.xlsx"',
    );
    expect(response.headers.get("cache-control")).toBe("public, max-age=86400");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });

  it("refuses bytes that don't match the sha256", async () => {
    const response = await handleEnrollmentReportRequest(
      "2025-26",
      fetchReturning(new Uint8Array([1, 2, 3])),
      workbooks,
    );
    expect(response.status).toBe(502);
  });
});
