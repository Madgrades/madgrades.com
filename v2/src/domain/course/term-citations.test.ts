import { buildTermCitations, termCitationId } from "./term-citations.ts";
import { termSourceMap, type TermSource } from "./term-source.ts";

const fall2020: TermSource = {
  termCode: 1212,
  pdfPageStart: 290,
  pdfPageEnd: 290,
  cleanCsvLineStart: 120,
  cleanCsvLineEnd: 125,
  rawCsvLineStart: 400,
  rawCsvLineEnd: 405,
  pdfUrl:
    "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1212-grades.pdf#page=290",
  cleanCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1212.csv#L120-L125",
  rawCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1212-PDGR.csv#L400-L405",
};

const spring2026: TermSource = {
  termCode: 1264,
  pdfPageStart: 110,
  pdfPageEnd: 111,
  cleanCsvLineStart: 421,
  cleanCsvLineEnd: 424,
  rawCsvLineStart: 812,
  rawCsvLineEnd: 815,
  pdfUrl:
    "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1264-grades.pdf#page=110",
  cleanCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv#L421-L424",
  rawCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1264-PDGR.csv#L812-L815",
};

describe("buildTermCitations", () => {
  it("orders citations newest first, marks the highlighted term, and builds links", () => {
    const citations = buildTermCitations({
      terms: [
        { termCode: 1212, termLabel: "Fall 2020", gpa: 3.18 },
        { termCode: 1222, termLabel: "Fall 2021", gpa: 3.25 },
        { termCode: 1264, termLabel: "Spring 2026", gpa: 3.41 },
        // Duplicate entry should be ignored.
        { termCode: 1264, termLabel: "Spring 2026", gpa: 3.41 },
      ],
      sources: termSourceMap([fall2020, spring2026]),
      selectedTermCode: 1212,
      reportable: true,
    });

    expect(citations).toHaveLength(2);
    expect(citations[0]?.termCode).toBe(1264);
    expect(citations[0]?.highlighted).toBe(false);
    expect(citations[0]?.pdfHref).toBe("/sources/pdf/1264.pdf#page=110");
    expect(citations[0]?.pdfPages).toBe("pp. 110\u2013111");
    expect(citations[0]?.csvHref).toBe(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421-L424",
    );
    expect(citations[0]?.report).toEqual({
      termLabel: "Spring 2026",
      gpa: "3.41",
      pdfHref: "/sources/pdf/1264.pdf#page=110",
      pdfPages: "pp. 110\u2013111",
      csvHref:
        "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421-L424",
      csvLines: "L421-L424",
    });

    expect(citations[1]?.termCode).toBe(1212);
    expect(citations[1]?.highlighted).toBe(true);
    expect(citations[1]?.pdfHref).toBe("/sources/pdf/1212.pdf#page=290");
    expect(citations[1]?.pdfPages).toBe("p. 290");
    expect(citations[1]?.report?.termLabel).toBe("Fall 2020");
    expect(citations[1]?.report?.gpa).toBe("3.18");
  });

  it("skips terms whose provenance has neither PDF nor CSV URL", () => {
    const empty: TermSource = {
      ...fall2020,
      pdfUrl: "",
      cleanCsvUrl: "",
      rawCsvUrl: "",
    };
    const citations = buildTermCitations({
      terms: [{ termCode: 1212, termLabel: "Fall 2020" }],
      sources: termSourceMap([empty]),
    });
    expect(citations).toEqual([]);
  });

  it("carries each term's A to F counts for its row in the chart's sources", () => {
    const counts = { A: 12, AB: 8, B: 5, BC: 2, C: 1, D: 0, F: 1 };
    const [citation] = buildTermCitations({
      terms: [{ termCode: 1264, termLabel: "Spring 2026", gpa: 3.5, counts }],
      sources: termSourceMap([spring2026]),
    });
    expect(citation?.counts).toEqual(counts);
  });
});

describe("termCitationId", () => {
  it("names a term's row in a citation list", () => {
    expect(termCitationId("gpa-term", 1264)).toBe("gpa-term-1264");
  });
});
