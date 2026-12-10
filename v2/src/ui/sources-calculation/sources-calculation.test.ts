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
            reportHref:
              "mailto:hello@madgrades.com?subject=Data%20issue&body=Spring%202026",
          },
        ],
      },
    });
    expect(html).toContain('<details id="sources"');
    expect(html).not.toContain('id="sources" open');
    expect(html).toContain("Sources &amp; calculation");
    expect(html).toContain("1 grade report");
    expect(html).toContain("<math");
    expect(html).toContain("<mfrac>");
    expect(html).toContain("<mn>120</mn>");
    expect(html).toContain("<mn>4.0</mn>");
    expect(html).toContain("<mn>300</mn>");
    expect(html).toContain("3.41");
    expect(html).toContain("Excludes 13 non-letter grades");
    expect(html).toContain("redacted (***)");
    expect(html).toContain('href="/sources/pdf/1264.pdf#page=110"');
    expect(html).toContain('target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('href="/about#methodology"');
  });

  it("renders nothing when there are no grades and no citations", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SourcesCalculation, {
      props: {
        grades: { kind: "none" },
        citations: [],
      },
    });
    expect(html).not.toContain("<details");
  });
});
