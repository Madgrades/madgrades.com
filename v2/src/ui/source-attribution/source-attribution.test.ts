import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { TermSource } from "../../domain/course/term-source.ts";
import SourceAttribution from "./source-attribution.astro";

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

describe("SourceAttribution", () => {
  it("renders single-term PDF, CSV, and Raw CSV links when term provenance exists", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        termSource: spring2026,
        termLabel: "Spring 2026",
      },
    });
    expect(html).toContain("Source:");
    expect(html).toContain("Spring 2026 PDF (p. 110)");
    expect(html).toContain('href="/sources/pdf/1264.pdf#page=110"');
    expect(html).toContain(">CSV</a>");
    expect(html).toContain(spring2026.cleanCsvUrl);
    expect(html).toContain(">Raw CSV</a>");
    expect(html).toContain(spring2026.rawCsvUrl);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("formats a multi-page PDF range as pp. start–end", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        termSource: { ...spring2026, pdfPageEnd: 111 },
        termLabel: "Spring 2026",
      },
    });
    expect(html).toContain("Spring 2026 PDF (pp. 110\u2013111)");
  });

  it("renders cumulative archive attribution without a jump link when no term sources exist", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        hasTermSources: false,
        termTableHref: "#gpa-by-term",
      },
    });
    expect(html).toContain("UW-Madison Registrar grade reports");
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-pdf-archive",
    );
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-course-data",
    );
    expect(html).not.toContain("#gpa-by-term");
  });

  it("adds an in-page jump link to the GPA by term table when per-term sources exist", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        hasTermSources: true,
        termTableHref: "#gpa-by-term",
      },
    });
    expect(html).toContain('href="#gpa-by-term"');
    expect(html).toContain(">By term</a>");
  });

  it("renders a pre-filled Report a data issue disclosure when report context is provided", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        termSource: spring2026,
        termLabel: "Spring 2026",
        report: {
          entityKind: "course",
          entityName: "COMP SCI 577: Introduction to Algorithms",
          entityCode: "gxsj",
          pagePath: "/courses/gxsj/introduction-to-algorithms?termCode=1264",
          termFilter: "Spring 2026",
          termSource: spring2026,
        },
      },
    });
    expect(html).toContain("Report a data issue");
    expect(html).toContain("Email hello@madgrades.com");
    expect(html).toContain("Open a GitHub issue");
    expect(html).toContain("mailto:hello@madgrades.com?subject=");
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-extractor/issues/new?",
    );
  });
});
