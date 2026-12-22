import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { EnrollmentPoint } from "../../../domain/course/enrollment-history.ts";
import {
  termSourceMap,
  type TermSource,
} from "../../../domain/course/term-source.ts";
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
  { term: term(1244), students: 1180, soFar: false },
  { term: term(1252), students: 1234, soFar: false },
  { term: term(1254), students: undefined, missing: "no-count" },
  { term: term(1262), students: 1302, soFar: false },
];

// Where three counted terms sit in their Instructional Reports, as api-v2
// sends them; a summer the chart leaves out has one too.
const dirSource = (termCode: number, page: number): TermSource => ({
  termCode,
  pdfPageStart: page,
  pdfPageEnd: page,
  cleanCsvLineStart: page * 10,
  cleanCsvLineEnd: page * 10 + 3,
  rawCsvLineStart: 0,
  rawCsvLineEnd: 0,
  pdfUrl: `https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/dir/${String(termCode)}-dir.pdf`,
  cleanCsvUrl: `https://github.com/Madgrades/madgrades-course-data/blob/main/clean/dir/${String(termCode)}.csv#L${String(page * 10)}-L${String(page * 10 + 3)}`,
  rawCsvUrl: "",
});
const sources = termSourceMap([
  dirSource(1244, 101),
  dirSource(1252, 202),
  dirSource(1256, 50),
  dirSource(1262, 303),
]);

async function render(
  shown: readonly EnrollmentPoint[] = points,
  locale: RenderLocale = "en",
  sourcesByTerm: ReadonlyMap<number, TermSource> = sources,
  of: "course" | "subject" = "course",
): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () =>
    container.renderToString(EnrollmentHistory, {
      props: {
        of,
        points: shown,
        downloadName: "comp-sci-577-students-enrolled",
        imageTitle: "Introduction to Algorithms: Students enrolled each term",
        sources: sourcesByTerm,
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
  it("is a section shown directly, headed by its title", async () => {
    const html = await render();
    expect(html).toMatch(/<section class="enrollment-history"[^>]*>/);
    expect(html).not.toContain('<details class="enrollment-history');
    expect(html).toMatch(/<h2[^>]*>Students enrolled each term<\/h2>/);
    expect(html).toContain("Students enrolled each term");
    expect(html).toContain("Fall and spring, Spring 2024 to Fall 2025");
  });

  it("draws a bar per term with a count and no line joining them", async () => {
    const html = await render();
    const plot = /<svg[^>]*role="img"[^>]*>(.*?)<\/svg>/s.exec(html)?.[1] ?? "";
    // Three counts, so three bars; Spring 2025 has none.
    expect(plot.match(/<rect class="eh-bar"/g)).toHaveLength(3);
    // The only paths are the two views' grids: per-term counts are
    // discrete, so no line joins them.
    expect(plot.match(/<path/g)).toHaveLength(2);
    expect(plot.match(/<path class="eh-grid"/g)).toHaveLength(2);
    expect(plot).not.toMatch(/<(polyline|line)\b/);
  });

  it("offers GPA by term's Dots, Bars and Table views, Dots first", async () => {
    const html = await render();
    expect(html).toMatch(
      /<section[^>]*class="chart-card[^"]*"[^>]*data-view="dots"/,
    );
    const views = [...html.matchAll(/data-chart-view="(\w+)"/g)].map(
      (match) => match[1],
    );
    expect(views).toEqual(["dots", "chart", "table"]);
    expect(html).toMatch(
      /data-chart-view="dots" aria-pressed="true"[\s\S]*?<span[^>]*>Dots<\/span>/,
    );
  });

  it("draws a dot per term with a count on an axis zoomed to the counts", async () => {
    const html = await render();
    // Three counts, so three dots; Spring 2025 has none, a gap.
    const marks = [
      ...html.matchAll(/<span class="eh-mark[^"]*" style="top:([\d.]+)%"/g),
    ].map((match) => Number(match[1]));
    expect(marks).toHaveLength(3);
    // 1,180 to 1,302 on 1,000 to 1,400: none at the axis's ends.
    expect(marks[0]).toBeCloseTo(55);
    expect(marks[2]).toBeCloseTo(24.5);
    const dotsTicks =
      /<div class="eh-y-ticks eh-dots-ticks"[^>]*>(.*?)<\/div>/s.exec(
        html,
      )?.[1] ?? "";
    expect(
      [...dotsTicks.matchAll(/>([^<]+)<\/span>/g)].map((m) => m[1]?.trim()),
    ).toEqual(["1K", "1.2K", "1.4K"]);
  });

  it("marks a term in progress's dot as it marks its bar", async () => {
    const html = await render([
      { term: term(1252), students: 400, soFar: false },
      { term: term(1254), students: 120, soFar: true },
    ]);
    expect(html).toContain('<span class="eh-mark eh-so-far"');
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
      "<strong>Spring 2025</strong>No count in the report",
    );
  });

  it("cites each term's Instructional Report page like the grade charts", async () => {
    const html = await render();
    // The grade charts' per-term citation list, one row per counted term;
    // the summer's source is left out with the summer.
    expect(html).toMatch(/<details class="citations"/);
    expect(
      html.match(/<li id="enrollment-term-\d+" class="citation-row/g),
    ).toHaveLength(3);
    expect(html).toContain(
      '<a href="/sources/dir/1262.pdf#page=303" target="_blank" rel="noopener noreferrer">Instructional Report p. 303</a>',
    );
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/dir/1262.csv?plain=1#L3030-L3033",
    );
    expect(html).not.toContain("enrollment-term-1256");
    expect(html).not.toContain("madgrades-pdf-archive/tree/main/dir");
  });

  it("credits the reports in one line when the API has no sources yet", async () => {
    const html = await render(points, "en", new Map());
    expect(html).not.toMatch(/<details class="citations"/);
    expect(html).toContain(
      "UW-Madison Registrar Departmental Instructional Reports",
    );
    // The table has no Source column to leave empty.
    expect(html).not.toContain('class="source-cell"');
    expect(html).toContain("Report a data issue");
    // Its links open the reports' own folders, not the archives' roots.
    expect(html).toContain(
      'href="https://github.com/Madgrades/madgrades-pdf-archive/tree/main/dir"',
    );
    expect(html).toContain(
      'href="https://github.com/Madgrades/madgrades-course-data/tree/main/clean/dir"',
    );
    expect(html).not.toContain(
      'href="https://github.com/Madgrades/madgrades-pdf-archive"',
    );
  });

  it("offers a data issue report for the chart and each term", async () => {
    const html = await render();
    expect(html).toMatch(/data-issue-report="email"/);
    expect(html).toMatch(
      /data-term-report="Fall 2025"[^>]*data-pages="p. 303"[^>]*data-lines="L3030-L3033"/,
    );
  });

  it("has a table of every term with its sources for the table view", async () => {
    const html = await render();
    expect(html).toMatch(
      /<th scope="row"[^>]*>Fall 2025<\/th><td[^>]*>1,302<a class="term-cite" href="#enrollment-term-1262"/,
    );
    expect(html).toContain("§ links to that term&#39;s Instructional Report.");
    expect(html).toMatch(
      /<td class="source-cell"[^>]*><span class="source-cell-inner"/,
    );
    // A term with no count has no source to cite.
    expect(html).toMatch(
      /<th scope="row"[^>]*>Spring 2025<\/th><td[^>]*>No count in the report<\/td><td class="source-cell"[^>]*><\/td>/,
    );
  });

  it("marks a term in progress as so far, in its bar, tip, table and key", async () => {
    const html = await render([
      { term: term(1262), students: 1302, soFar: false },
      { term: term(1264), students: undefined, missing: "not-offered" },
      { term: term(1272), students: 449, soFar: true },
    ]);
    expect(html.match(/class="eh-bar eh-so-far"/g)).toHaveLength(1);
    expect(html).toContain(
      "<strong>Fall 2026, so far</strong>449 students enrolled",
    );
    expect(html).toMatch(/<th scope="row"[^>]*>Fall 2026, so far<\/th>/);
    expect(html).toContain(
      "Fall 2026 is in progress, so its count may change.",
    );
    // A term the course wasn't offered says so, not "no count".
    expect(html).toContain("<strong>Spring 2026</strong>Not offered");
  });

  it("says what it counts and how that differs from students graded", async () => {
    const html = await render();
    expect(html).toContain(
      "from the Registrar&#39;s Departmental Instructional Report.",
    );
    expect(html).toMatch(
      /class="help-tip"[^>]*aria-label="This counts every student in the course.{1,6}s sections\. The grade charts above count only A to F grades/,
    );
    // Nothing on the page shows a rank, and "10th day" is insider wording.
    expect(html).not.toContain("rank");
    expect(html).not.toContain("10th");
  });

  it("says why it starts later than GPA by term, and only then", async () => {
    const same = await render(points, "en", sources);
    expect(same).not.toContain("GPA by term above");
    // A term in progress at the end is the "so far" key's to explain.
    const inProgress = await render(
      [
        { term: term(1262), students: 1302, soFar: false },
        { term: term(1264), students: 449, soFar: true },
      ],
      "en",
      sources,
    );
    expect(inProgress).not.toContain("GPA by term above");
  });

  it("names a subject's courses in its notes on a subject page", async () => {
    const gaps: EnrollmentPoint[] = [
      { term: term(1244), students: 2864, soFar: false },
      { term: term(1252), students: undefined, missing: "not-offered" },
      { term: term(1254), students: 2806, soFar: false },
    ];
    const html = await render(gaps, "en", sources, "subject");
    expect(html).toContain(
      "Students in this subject&#39;s courses each fall and spring, from the Registrar&#39;s Departmental Instructional Reports.",
    );
    expect(html).toMatch(
      /aria-label="This counts every student in the sections of the subject.{1,6}s courses\. A course listed under more than one subject counts once here, with all of its students\./,
    );
    expect(html).toContain("No courses offered");
    expect(html).not.toContain("Instructional Reports start");
    expect(html).not.toContain("Instructional Reports first count");
    expect(html).not.toContain("the course&#39;s sections");
    expect(html).not.toContain("this course&#39;s");
  });

  it("names a single term once in its subtitle", async () => {
    const html = await render([
      { term: term(1244), students: 120, soFar: false },
    ]);
    expect(html).toContain(">Spring 2024</p>");
    expect(html).not.toContain("Spring 2024 to Spring 2024");
    expect(html).toContain(
      'aria-label="Chart of students enrolled in Spring 2024"',
    );
  });

  it("labels few enough terms on a phone that their names never meet", async () => {
    const short = await render([
      { term: term(1262), students: 90, soFar: false },
      { term: term(1264), students: undefined, missing: "not-offered" },
      { term: term(1272), students: 40, soFar: true },
    ]);
    // Three terms: every name on a desktop, the first and last on a phone.
    const ticks = short.slice(short.indexOf('class="eh-x-ticks'));
    expect(ticks).toMatch(/class="eh-desktop-only[^"]*"[^>]*>Spring 2026</);
    expect(ticks).not.toMatch(/class="eh-desktop-only[^"]*"[^>]*>Fall 2025</);
    expect(ticks).not.toMatch(/class="eh-desktop-only[^"]*"[^>]*>Fall 2026</);
    // Centred under their bars on a short range, not pulled inward.
    expect(ticks).not.toContain("eh-first");
    expect(ticks).not.toContain("eh-last");
  });

  it("translates its copy", async () => {
    const html = await render(points, "zh-CN");
    expect(html).toContain("每学期选课人数");
  });
});
