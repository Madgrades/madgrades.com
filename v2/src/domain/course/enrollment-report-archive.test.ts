import { describe, expect, it } from "vitest";
import {
  enrollmentReportHref,
  enrollmentReports,
} from "./enrollment-report-archive.ts";

const blob = (path: string) =>
  `https://github.com/Madgrades/madgrades-pdf-archive/blob/3390783ddc9a9833506f4759991a87d1deeead40/${path}`;

describe("enrollmentReportHref", () => {
  it("serves an archived enrollment report from the site, by year", () => {
    expect(
      enrollmentReportHref(
        blob("dapir/top-100/2025-26/2025-26_100_Largest_Courses.xlsx"),
      ),
    ).toBe("/sources/enrollment-report/2025-26.xlsx");
    // 2020-21's file is named with an underscore; the year comes from the list.
    expect(
      enrollmentReportHref(
        blob("dapir/top-100/2020-21/2020_21_100_Largest_Courses.xlsx"),
      ),
    ).toBe("/sources/enrollment-report/2020-21.xlsx");
  });

  it("leaves any other URL as it is", () => {
    for (const url of [
      blob("dapir/top-100/2030-31/2030-31_100_Largest_Courses.xlsx"),
      blob("grades/1244-grades.pdf"),
      "https://example.org/dapir/top-100/2025-26/2025-26_100_Largest_Courses.xlsx",
    ]) {
      expect(enrollmentReportHref(url)).toBe(url);
    }
  });

  it("lists each year once, with the archive path and a sha256", () => {
    expect(enrollmentReports.size).toBe(16);
    for (const [year, { path, sha256 }] of enrollmentReports) {
      expect(path).toMatch(new RegExp(`^dapir/top-100/${year}/[^/]+\\.xlsx$`));
      expect(sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });
});
