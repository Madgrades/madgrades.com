/**
 * Madgrades' archived copies of UW's yearly enrollment report, its list of
 * the 100 largest courses (a workbook from UW–Madison's office of Data,
 * Academic Planning & Institutional Research). madgrades-pdf-archive keeps
 * each in git, and the API cites one as a GitHub blob URL; the site serves it
 * itself at `/sources/enrollment-report/<year>.xlsx`, only for the years
 * listed here, and only bytes whose sha256 matches.
 */
const ARCHIVE_BLOB_URL =
  "https://github.com/Madgrades/madgrades-pdf-archive/blob/";

/** Where the site fetches an archived workbook: the archive's main branch. */
export const ENROLLMENT_REPORT_RAW_URL =
  "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/";

/** An archived workbook: its path in the archive and its sha256. */
export interface ArchivedWorkbook {
  readonly path: string;
  readonly sha256: string;
}

/**
 * Each academic year's workbook, from madgrades-pdf-archive's
 * `manifest/dapir-top-100.tsv`; a new year is added here when the archive
 * adds it.
 */
export const enrollmentReports: ReadonlyMap<string, ArchivedWorkbook> = new Map(
  [
    [
      "2010-11",
      {
        path: "dapir/top-100/2010-11/2010-11_100_Largest_Courses.xlsx",
        sha256:
          "c50d3e8592eb4737bf0b24ec4c49550a98331e0dffaa3f35828a05a67c8f4430",
      },
    ],
    [
      "2011-12",
      {
        path: "dapir/top-100/2011-12/2011-12_100_Largest_Courses.xlsx",
        sha256:
          "49c86eb5dea36a4f7fa8aa7b6f681ac706e2c0b0e03f7d0dfe810017f589a80a",
      },
    ],
    [
      "2012-13",
      {
        path: "dapir/top-100/2012-13/2012-13_100_Largest_Courses.xlsx",
        sha256:
          "53d4276e138cfd5bb965f84e2df24af933eaee20be40ced928f4c545e612ef1a",
      },
    ],
    [
      "2013-14",
      {
        path: "dapir/top-100/2013-14/2013-14_100_Largest_Courses.xlsx",
        sha256:
          "9646f25134f9c017dcbaea51006a898962209751e9891d44b4e39cd5a9021bc9",
      },
    ],
    [
      "2014-15",
      {
        path: "dapir/top-100/2014-15/2014-15_100_Largest_Courses.xlsx",
        sha256:
          "252ab5e1cfa646c5b79da232a98f24ede8d412115b9e27843386bc61738ee6bf",
      },
    ],
    [
      "2015-16",
      {
        path: "dapir/top-100/2015-16/2015-16_100_Largest_Courses.xlsx",
        sha256:
          "bb0c1245f29b1a1c0460343d18f116d83f059a7f871419338f8627dd8226fbc6",
      },
    ],
    [
      "2016-17",
      {
        path: "dapir/top-100/2016-17/2016-17_100_Largest_Courses.xlsx",
        sha256:
          "8608160122a4989c1d8ea61d1453c7509fde2e8f8b6e3fb134f0b2d30124ac84",
      },
    ],
    [
      "2017-18",
      {
        path: "dapir/top-100/2017-18/2017-18_100_Largest_Courses.xlsx",
        sha256:
          "ab612f08e96f9bf1e78029f5ad0f68da568bd46421b84ba268cae22585099fac",
      },
    ],
    [
      "2018-19",
      {
        path: "dapir/top-100/2018-19/2018-19_100_Largest_Courses.xlsx",
        sha256:
          "3ec9f33f530381f82c4edceed64bacae57b7f28d6fe785ac559aaab9dcf3cf73",
      },
    ],
    [
      "2019-20",
      {
        path: "dapir/top-100/2019-20/2019-20_100_Largest_Courses.xlsx",
        sha256:
          "4f37cbe5bea858b69e6c012af5d76c00253bc29b26b875431ad865ab467e473e",
      },
    ],
    [
      "2020-21",
      {
        path: "dapir/top-100/2020-21/2020_21_100_Largest_Courses.xlsx",
        sha256:
          "ddf2f041761dd250eb468765b657699fc8ddaa46242647d4f7656975b6d289a3",
      },
    ],
    [
      "2021-22",
      {
        path: "dapir/top-100/2021-22/2021-22_100_Largest_Courses.xlsx",
        sha256:
          "2c12d146278ee683671a11c14552448618612def005f31b9339280a96cfa92ef",
      },
    ],
    [
      "2022-23",
      {
        path: "dapir/top-100/2022-23/2022-23_100_Largest_Courses.xlsx",
        sha256:
          "5b84a0ba3717d42d943959e2558b90a947a29181ecd846532f171520de09c709",
      },
    ],
    [
      "2023-24",
      {
        path: "dapir/top-100/2023-24/2023-24_100_Largest_Courses.xlsx",
        sha256:
          "6294f53c24d38ebeba697b417b417e7aeb780c654810d4d5651f52a64f547b4e",
      },
    ],
    [
      "2024-25",
      {
        path: "dapir/top-100/2024-25/2024-25_100_Largest_Courses.xlsx",
        sha256:
          "639b80bef8b3a58f844cb30c850fe25df2e26c9c217e389a19cc125024066752",
      },
    ],
    [
      "2025-26",
      {
        path: "dapir/top-100/2025-26/2025-26_100_Largest_Courses.xlsx",
        sha256:
          "2054897ba0658c70a66cda067fff3a5addbd99e2f480ee835bfe43db825b1619",
      },
    ],
  ],
);

/**
 * The site's copy of an archived enrollment report for a source whose
 * `archiveUrl` is one of `enrollmentReports`' workbooks at any archive
 * commit; any other URL is returned as it is.
 */
export function enrollmentReportHref(archiveUrl: string): string {
  if (!archiveUrl.startsWith(ARCHIVE_BLOB_URL)) {
    return archiveUrl;
  }
  // The rest is `<commit>/<path>`.
  const rest = archiveUrl.slice(ARCHIVE_BLOB_URL.length);
  const path = rest.slice(rest.indexOf("/") + 1);
  for (const [year, workbook] of enrollmentReports) {
    if (workbook.path === path) {
      return `/sources/enrollment-report/${year}.xlsx`;
    }
  }
  return archiveUrl;
}
