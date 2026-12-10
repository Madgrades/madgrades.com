import {
  findTermSource,
  formatPdfPages,
  inlinePdfHref,
  plainCsvHref,
  termReportSource,
  termSourceMap,
  type TermSource,
} from "./term-source.ts";

const spring2026: TermSource = {
  termCode: 1264,
  pdfPageStart: 110,
  pdfPageEnd: 110,
  cleanCsvLineStart: 421,
  cleanCsvLineEnd: 421,
  rawCsvLineStart: 812,
  rawCsvLineEnd: 812,
  pdfUrl:
    "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1264-grades.pdf#page=110",
  cleanCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv#L421",
  rawCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1264-PDGR.csv#L812",
};

const fall2025: TermSource = {
  termCode: 1262,
  pdfPageStart: 110,
  pdfPageEnd: 111,
  cleanCsvLineStart: 300,
  cleanCsvLineEnd: 304,
  rawCsvLineStart: 600,
  rawCsvLineEnd: 604,
  pdfUrl:
    "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1262-grades.pdf#page=110",
  cleanCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1262.csv#L300-L304",
  rawCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1262-PDGR.csv#L600-L604",
};

describe("formatPdfPages", () => {
  it("formats a single page as p. N", () => {
    expect(formatPdfPages({ pdfPageStart: 110, pdfPageEnd: 110 })).toBe(
      "p. 110",
    );
    expect(formatPdfPages({ pdfPageStart: 110, pdfPageEnd: 0 })).toBe("p. 110");
  });

  it("formats a multi-page span as pp. start–end", () => {
    expect(formatPdfPages({ pdfPageStart: 110, pdfPageEnd: 111 })).toBe(
      "pp. 110\u2013111",
    );
  });

  it("returns undefined when the starting page is missing or non-positive", () => {
    expect(formatPdfPages({ pdfPageStart: 0, pdfPageEnd: 0 })).toBeUndefined();
    expect(formatPdfPages({ pdfPageStart: -1, pdfPageEnd: 5 })).toBeUndefined();
  });
});

describe("termSourceMap and findTermSource", () => {
  it("indexes valid term codes and ignores non-positive codes", () => {
    const map = termSourceMap([
      spring2026,
      fall2025,
      { ...spring2026, termCode: 0 },
    ]);
    expect(map.size).toBe(2);
    expect(map.get(1264)).toEqual(spring2026);
    expect(map.get(1262)).toEqual(fall2025);
  });

  it("handles undefined sources cleanly", () => {
    expect(termSourceMap(undefined).size).toBe(0);
    expect(findTermSource(undefined, 1264)).toBeUndefined();
    expect(findTermSource([spring2026], undefined)).toBeUndefined();
    expect(findTermSource([spring2026], 1252)).toBeUndefined();
    expect(findTermSource([spring2026], 1264)).toEqual(spring2026);
  });
});

describe("inlinePdfHref and plainCsvHref", () => {
  it("routes PDF links through the same-origin /sources/pdf endpoint", () => {
    expect(inlinePdfHref(spring2026)).toBe("/sources/pdf/1264.pdf#page=110");
    expect(inlinePdfHref(termReportSource(1264))).toBe("/sources/pdf/1264.pdf");
    expect(inlinePdfHref({ ...spring2026, pdfUrl: "" })).toBeUndefined();
  });

  it("adds plain=1 to GitHub CSV line URLs without duplicating it", () => {
    expect(plainCsvHref(spring2026.cleanCsvUrl)).toBe(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421",
    );
    expect(plainCsvHref(fall2025.cleanCsvUrl)).toBe(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1262.csv?plain=1#L300-L304",
    );
    expect(
      plainCsvHref(
        "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1262.csv?plain=1#L300-L304",
      ),
    ).toBe(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1262.csv?plain=1#L300-L304",
    );
    expect(plainCsvHref("")).toBeUndefined();
  });
});
