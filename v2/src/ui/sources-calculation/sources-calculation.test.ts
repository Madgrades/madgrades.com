import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../domain/grades/grades.ts";
import { nonLetterFromCounts } from "../../domain/grades/non-letter-grades.ts";
import SourcesCalculation from "./sources-calculation.astro";

describe("SourcesCalculation", () => {
  it("renders collapsed #sources disclosure with MathML GPA equation, notes, citations, and methodology link", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourcesCalculation, {
      props: {
        id: "sources",
        blocks: [
          {
            mark: "†",
            grades: gradesFromCounts({
              A: 120,
              AB: 80,
              B: 60,
              BC: 20,
              C: 15,
              D: 3,
              F: 2,
            }),
            nonLetter: nonLetterFromCounts({
              S: 10,
              U: 2,
              CR: 0,
              N: 0,
              P: 0,
              I: 1,
              NW: 0,
              NR: 0,
              Other: 0,
            }),
            scopeLabel: "All time",
            range: "Fall 2020 to Spring 2026",
            citations: [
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
            ],
          },
        ],
      },
    });
    expect(html).toContain('<details id="sources"');
    expect(html).not.toContain('id="sources" open');
    // With one GPA, the whole disclosure is its dagger's footnote.
    expect(html).toMatch(
      /<details id="sources"[^>]*data-footnote[^>]*tabindex="-1"/,
    );
    expect(html).toMatch(/data-footnote-mark>†<\/span> GPA calculation/);
    expect(html).toContain("Sources &amp; calculation");
    expect(html).toContain("1 grade report");
    expect(html).toContain("<math");
    expect(html).toContain("<mfrac>");
    expect(html).toContain("<mn>120</mn>");
    expect(html).toContain("<mn>4.0</mn>");
    expect(html).toContain("<mn>300</mn>");
    expect(html).toContain("3.41");
    expect(html).toContain("Leaves out 13 grades outside A to F");
    expect(html).toContain("(shown as ***)");
    expect(html).toContain('href="/sources/pdf/1264.pdf#page=110"');
    expect(html).toContain('target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('href="/about#methodology"');
  });

  it("renders nothing when there are no grades and no citations", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourcesCalculation, {
      props: {
        blocks: [{ mark: "†", grades: { kind: "none" }, citations: [] }],
      },
    });
    expect(html).not.toContain("<details");
  });

  it("renders one labelled calculation per block, each under its own anchor with its own reports", async () => {
    const container = await AstroContainer.create();
    const citation = (termCode: number, termLabel: string) => ({
      termCode,
      termLabel,
      highlighted: false,
      pdfHref: `/sources/pdf/${String(termCode)}.pdf#page=10`,
      pdfPages: "p. 10",
    });
    const html = await container.renderToString(SourcesCalculation, {
      props: {
        id: "sources",
        blocks: [
          {
            anchorId: "sources-selection",
            mark: "†",
            grades: gradesFromCounts({
              A: 10,
              AB: 0,
              B: 0,
              BC: 0,
              C: 0,
              D: 0,
              F: 0,
            }),
            scopeLabel: "DENISE RATTERMAN",
            range: "Spring 2026",
            citations: [citation(1264, "Spring 2026")],
          },
          {
            anchorId: "sources-cumulative",
            mark: "‡",
            grades: gradesFromCounts({
              A: 0,
              AB: 0,
              B: 10,
              BC: 0,
              C: 0,
              D: 0,
              F: 0,
            }),
            scopeLabel: "Cumulative",
            range: "Fall 2024 to Spring 2026",
            citations: [
              citation(1264, "Spring 2026"),
              citation(1252, "Fall 2024"),
            ],
          },
        ],
      },
    });
    expect(html).toContain('<details id="sources"');
    // The summary counts each Registrar report once across both blocks.
    expect(html).toContain("2 grade reports");
    const selection =
      /id="sources-selection"[\s\S]*?(?=id="sources-cumulative")/.exec(
        html,
      )?.[0] ?? "";
    const cumulative = /id="sources-cumulative"[\s\S]*$/.exec(html)?.[0] ?? "";
    expect(selection).toContain(
      "GPA calculation (DENISE RATTERMAN, Spring 2026)",
    );
    expect(selection).toContain('<mn class="math-result">4.00</mn>');
    expect(selection).toContain("grade reports (1)");
    expect(selection).not.toContain("1252.pdf");
    expect(cumulative).toContain(
      "GPA calculation (Cumulative, Fall 2024 to Spring 2026)",
    );
    expect(cumulative).toContain('<mn class="math-result">3.00</mn>');
    expect(cumulative).toContain("grade reports (2)");
    expect(cumulative).toContain("1252.pdf");
    // Each calculation is a section headed by its GPA, with its reports as a
    // nested, lower-level heading.
    // Each is the footnote of its GPA's dagger: focusable, and headed by the
    // dagger's own mark; the folded summary repeats both marks.
    expect(selection).toMatch(
      /^id="sources-selection"[^>]*data-footnote[^>]*tabindex="-1"[^>]*>\s*<h3[^>]*><span class="sc-mark[^"]*" data-footnote-mark>†<\/span> GPA calculation/,
    );
    expect(cumulative).toMatch(
      /<span class="sc-mark[^"]*" data-footnote-mark>‡<\/span> GPA calculation/,
    );
    expect(html).toMatch(/<span aria-hidden="true">† ‡ <\/span>/);
    expect(selection).toMatch(
      /<div class="sc-reports"><h4[^>]*>UW-Madison Office of the Registrar grade reports \(1\)<\/h4>/,
    );
  });

  it("cites each term of a scope with only grades outside A to F, without a GPA", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourcesCalculation, {
      props: {
        id: "sources",
        blocks: [
          {
            mark: "†",
            grades: { kind: "none" },
            nonLetter: nonLetterFromCounts({
              S: 0,
              U: 0,
              CR: 300,
              N: 13,
              P: 0,
              I: 0,
              NW: 0,
              NR: 0,
              Other: 0,
            }),
            scopeLabel: "Cumulative",
            range: "Fall 2014 to Spring 2026",
            citations: [1264, 1262].map((termCode) => ({
              termCode,
              termLabel: termCode === 1264 ? "Spring 2026" : "Fall 2025",
              highlighted: false,
              pdfHref: `/sources/pdf/${String(termCode)}.pdf#page=241`,
              pdfPages: "p. 241",
              csvHref: `https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/${String(termCode)}.csv?plain=1#L5399`,
              report: { termLabel: "Fall 2025" },
            })),
          },
        ],
      },
    });
    expect(html).toContain(
      "Grades outside A to F (Cumulative, Fall 2014 to Spring 2026)",
    );
    expect(html).toContain("313 grades outside A to F");
    expect(html).toContain("They don&#39;t count toward GPA");
    expect(html).not.toContain("GPA calculation");
    expect(html).toContain("/sources/pdf/1262.pdf#page=241");
    expect(html).toContain("1262.csv?plain=1#L5399");
    expect(html).toContain("2 grade reports");
  });

  it("defers citation rows behind data-lazy-html while keeping the headline MathML equation inline", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourcesCalculation, {
      props: {
        id: "sources",
        blocks: [
          {
            mark: "†",
            grades: gradesFromCounts({
              A: 10,
              AB: 0,
              B: 0,
              BC: 0,
              C: 0,
              D: 0,
              F: 0,
            }),
            citations: [
              {
                termCode: 1264,
                termLabel: "Spring 2026",
                highlighted: false,
                pdfHref: "/sources/pdf/1264.pdf#page=110",
                pdfPages: "p. 110",
              },
            ],
            citationsHref: "/courses/gxsj/citations.json?kind=sources&block=0",
          },
        ],
      },
    });
    expect(html).toContain("1 grade report");
    expect(html).toContain('<mn class="math-result">4.00</mn>');
    expect(html).toContain(
      'data-lazy-html="/courses/gxsj/citations.json?kind=sources&amp;block=0"',
    );
    expect(html).not.toContain("/sources/pdf/1264.pdf#page=110");
  });
});
