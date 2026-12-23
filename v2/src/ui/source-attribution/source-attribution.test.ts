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
    expect(html).toContain("Spring 2026 Grade Report (p. 110)");
    expect(html).toContain('href="/sources/pdf/1264.pdf#page=110"');
    expect(html).toContain(">CSV</span>");
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421",
    );
    expect(html).toContain(">Raw CSV</span>");
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1264-PDGR.csv?plain=1#L812",
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("keeps each dot with the link before it, so a wrapped line never starts with one", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: { termSource: spring2026, termLabel: "Spring 2026" },
    });
    const items = [
      ...html.matchAll(
        /<span class="item[^"]*">([\s\S]*?)<\/a>\s*(<span class="sep[^"]*"[^>]*>\s*·\s*<\/span>)?\s*<\/span>/g,
      ),
    ];
    // Three links: the first two end with a dot, the last has none.
    expect(items.map((item) => item[2] !== undefined)).toEqual([
      true,
      true,
      false,
    ]);
    // "Source:" shares the first link's item, so it never sits alone.
    expect(items[0]?.[1]).toContain("Source:");
  });

  it("links the Guide page a page quotes, and reports with it", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        guide: {
          academicYear: "2026-27",
          href: "https://example.com/undergrad.pdf#page=757",
          page: 757,
        },
        report: {
          entityKind: "major",
          entityName: "Computer Sciences, BS",
          entityCode: "computer-sciences-bs",
          pagePath: "/majors/computer-sciences-bs",
          cited: [
            {
              label: "Guide",
              url: "https://example.com/undergrad.pdf#page=757",
            },
          ],
        },
      },
    });
    expect(html).toContain(
      "UW-Madison&#39;s 2026\u2060–\u206027 course catalog, page 757",
    );
    expect(html).toContain('href="https://example.com/undergrad.pdf#page=757"');
    expect(html).toContain(
      encodeURIComponent("Guide: https://example.com/undergrad.pdf#page=757"),
    );
  });

  it("shows links that say what they show without a Source: label", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        links: [
          {
            label: "Size rank: 2025–26 enrollment report",
            href: "/sources/enrollment-report/2025-26.xlsx",
            external: true,
          },
        ],
      },
    });
    expect(html).toContain("Size rank: 2025–26 enrollment report");
    expect(html).not.toContain("Source:");
  });

  it("formats a multi-page PDF range as pp. start–end", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        termSource: { ...spring2026, pdfPageEnd: 111 },
        termLabel: "Spring 2026",
      },
    });
    expect(html).toContain("Spring 2026 Grade Report (pp. 110\u2013111)");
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

  it("renders an expandable multi-term citations disclosure with per-row PDF, CSV, and Report links", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        termCitations: [
          {
            termCode: 1264,
            termLabel: "Spring 2026",
            highlighted: false,
            pdfHref: "/sources/pdf/1264.pdf#page=110",
            pdfPages: "p. 110",
            csvHref:
              "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421",
            report: { termLabel: "Spring 2026", gpa: "3.10" },
          },
          {
            termCode: 1212,
            termLabel: "Fall 2020",
            highlighted: true,
            pdfHref: "/sources/pdf/1212.pdf#page=290",
            pdfPages: "p. 290",
            csvHref:
              "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1212.csv?plain=1#L120-L125",
            report: { termLabel: "Fall 2020", gpa: "3.10" },
          },
        ],
      },
    });
    expect(html).toContain("UW-Madison Registrar");
    expect(html).toContain("2 semester reports");
    expect(html).toContain('href="/sources/pdf/1264.pdf#page=110"');
    expect(html).toContain("Grade Report p. 110");
    expect(html).toContain(">CSV</a>)");
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1212.csv?plain=1#L120-L125",
    );
    expect(html).toContain('aria-label="Report a data issue for Fall 2020"');
    expect(html).toContain('title="Report a data issue"');
    expect(html).not.toContain(">Report</a>");
    expect(html).toContain('aria-current="true"');
    expect(html).toContain("Selected");
    expect(html.indexOf("Spring 2026")).toBeLessThan(html.indexOf("Fall 2020"));
  });

  it("renders Office of the Registrar credit with semester count, span, and methodology link", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        semesterCount: 56,
        spanRange: "Fall 1996 to Spring 2026",
        methodologyHref: "/about#methodology",
      },
    });
    expect(html).toContain("UW-Madison Office of the Registrar");
    expect(html).toContain("56 semesters (Fall 1996 to Spring 2026)");
    expect(html).toContain('href="/about#methodology"');
    expect(html).toContain("Methodology");
  });

  it("shows each cited term's GPA calculation in a row the chart can link to (#592)", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        termCitations: [
          {
            termCode: 1264,
            termLabel: "Spring 2026",
            highlighted: false,
            pdfHref: "/sources/pdf/1264.pdf#page=110",
            pdfPages: "p. 110",
            counts: { A: 12, AB: 8, B: 5, BC: 2, C: 1, D: 0, F: 1 },
          },
        ],
        citationIdPrefix: "gpa-term",
      },
    });
    expect(html).toMatch(/<li id="gpa-term-1264" class="citation-row/);
    // (12×4 + 8×3.5 + 5×3 + 2×2.5 + 1×2 + 0×1 + 1×0) / 29 = 3.38
    // Typeset inline, as MathML like every calculation (#671).
    expect(html).toContain(
      '<math class="math math-inline" aria-label="GPA: (12 × 4.0 + 8 × 3.5 + 5 × 3.0 + 2 × 2.5 + 1 × 2.0 + 0 × 1.0 + 1 × 0) divided by 29 equals 3.38">',
    );
    expect(html).toContain("<mrow><mo>/</mo><mn>29</mn></mrow>");
    expect(html).toContain('<mn class="math-result">3.38</mn>');
    // The equations' rules ride with the list.
    expect(html).toContain(".math-inline{display:inline}");
    // A link to a row opens the collapsed list, as Sources does.
    expect(html).toMatch(
      /<details class="citations[^"]*"[^>]*data-sources-disclosure/,
    );
  });

  it("leaves rows without counts or an id prefix as they were", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        termCitations: [
          {
            termCode: 1264,
            termLabel: "Spring 2026",
            highlighted: false,
            pdfHref: "/sources/pdf/1264.pdf#page=110",
          },
        ],
      },
    });
    expect(html).not.toContain('id="gpa-term-1264"');
    expect(html).not.toContain("<math");
  });

  it("defers citation rows behind data-lazy-html while keeping report and equation support ready", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        termCitations: [
          {
            termCode: 1264,
            termLabel: "Spring 2026",
            highlighted: false,
            pdfHref: "/sources/pdf/1264.pdf#page=110",
            pdfPages: "p. 110",
            counts: { A: 12, AB: 8, B: 5, BC: 2, C: 1, D: 0, F: 1 },
            report: { termLabel: "Spring 2026", gpa: "3.38" },
          },
        ],
        citationIdPrefix: "gpa-term",
        citationsHref: "/courses/gxsj/citations.json?kind=gpa",
      },
    });
    expect(html).toContain("1 semester report");
    expect(html).toContain('data-citation-prefix="gpa-term"');
    expect(html).toContain(
      'data-lazy-html="/courses/gxsj/citations.json?kind=gpa"',
    );
    expect(html).not.toContain('id="gpa-term-1264"');
    expect(html).not.toContain("<math");
    expect(html).toContain(".math-inline{display:inline}");
  });
});

describe("SourceAttribution scope", () => {
  it("names whose reports a list is when a card cites two", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourceAttribution, {
      props: {
        scope: "COMP SCI 300",
        termCitations: [
          {
            termCode: 1264,
            termLabel: "Spring 2026",
            highlighted: false,
            pdfHref: "/sources/pdf/1264.pdf#page=110",
            pdfPages: "p. 110",
          },
        ],
      },
    });
    expect(html).toMatch(
      /<span class="scope">COMP SCI 300<\/span>[\s\S]*Source:[\s\S]*1 semester report/,
    );
  });
});
