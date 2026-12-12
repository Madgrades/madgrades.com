import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { EnrollmentPoint } from "../../../domain/course/enrollment-history.ts";
import { termFromCode, type Term } from "../../../domain/terms/term.ts";
import { withLocale, type RenderLocale } from "../../../i18n/i18n.ts";
import EnrollmentHistory from "./enrollment-history.astro";

const term = (code: number): Term => {
  const found = termFromCode(code);
  if (found === undefined) {
    throw new Error(`no term ${String(code)}`);
  }
  return found;
};

const points: EnrollmentPoint[] = [
  { term: term(1244), students: 1180 },
  { term: term(1252), students: 1234 },
  { term: term(1254), students: undefined },
  { term: term(1262), students: 1302 },
];

async function render(
  shown: readonly EnrollmentPoint[] = points,
  locale: RenderLocale = "en",
): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () =>
    container.renderToString(EnrollmentHistory, {
      props: {
        points: shown,
        downloadName: "comp-sci-577-students-enrolled",
        imageTitle: "Introduction to Algorithms: Students enrolled each term",
        report: {
          entityKind: "course",
          entityName: "COMP SCI 577: Introduction to Algorithms",
          entityCode: "577",
          pagePath: "/courses/gxsj",
        },
      },
    }),
  );
}

describe("EnrollmentHistory", () => {
  it("starts folded behind a plain toggle", async () => {
    const html = await render();
    expect(html).toMatch(/<details class="enrollment-history"[^>]*>/);
    expect(html).not.toMatch(/<details[^>]*\sopen/);
    expect(html).toContain("Show students enrolled each term");
    expect(html).toContain("Students enrolled each term");
    expect(html).toContain("Fall and spring, Spring 2024 to Fall 2025");
  });

  it("draws a bar per term with a count and no line joining them", async () => {
    const html = await render();
    const plot = /<svg[^>]*role="img"[^>]*>(.*?)<\/svg>/s.exec(html)?.[1] ?? "";
    // Three counts, so three bars; Spring 2025 has none.
    expect(plot.match(/<rect class="eh-bar"/g)).toHaveLength(3);
    // The only path is the grid: per-term counts are discrete.
    expect(plot.match(/<path/g)).toHaveLength(1);
    expect(plot).toMatch(/<path class="eh-grid"/);
    expect(plot).not.toMatch(/<polyline/);
  });

  it("tips each term with its count, or says it has none", async () => {
    const html = await render();
    // Each column is an image named by its tip; one is in the tab order.
    expect(html.match(/class="eh-column[^"]*"[^>]*role="img"/g)).toHaveLength(
      4,
    );
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain("<strong>Fall 2024</strong>1,234 students");
    expect(html).toContain(
      "<strong>Spring 2025</strong>Not offered or no count",
    );
  });

  it("cites each term's Instructional Report like the grade charts", async () => {
    const html = await render();
    // The grade charts' per-term citation list, one row per counted term.
    expect(html).toMatch(/<details class="citations"/);
    expect(
      html.match(/<li id="enrollment-term-\d+" class="citation-row/g),
    ).toHaveLength(3);
    expect(html).toMatch(
      /<a href="\/sources\/dir\/1262.pdf" target="_blank" rel="noopener noreferrer">Instructional Report<\/a>/,
    );
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/dir/1262.csv",
    );
    // No page: the API doesn't say where a course is in the report yet.
    expect(html).not.toMatch(/Instructional Report p\./);
    // No bare link to the archive's folder.
    expect(html).not.toContain("madgrades-pdf-archive/tree/main/dir");
  });

  it("offers a data issue report for the chart and each term", async () => {
    const html = await render();
    expect(html).toContain("Report a data issue");
    expect(html).toMatch(/data-issue-report="email"/);
    expect(html).toMatch(/data-term-report="Fall 2025"/);
  });

  it("has a table of every term with its sources for the table view", async () => {
    const html = await render();
    expect(html).toMatch(
      /<th scope="row"[^>]*>Fall 2025<\/th><td[^>]*>1,302<a class="term-cite" href="#enrollment-term-1262"/,
    );
    expect(html).toMatch(
      /<td class="source-cell"[^>]*><span class="source-cell-inner"/,
    );
    // A term with no count has no source to cite.
    expect(html).toMatch(
      /<th scope="row"[^>]*>Spring 2025<\/th><td[^>]*>Not offered or no count<\/td><td class="source-cell"[^>]*><\/td>/,
    );
  });

  it("translates its copy", async () => {
    const html = await render(points, "zh-CN");
    expect(html).toContain("每学期选课人数");
  });
});
