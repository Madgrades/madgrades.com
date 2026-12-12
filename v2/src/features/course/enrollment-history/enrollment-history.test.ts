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
      props: { points: shown, downloadName: "comp-sci-577-students-enrolled" },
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

  it("breaks the line at a term with no count", async () => {
    const html = await render();
    const line = /class="eh-line" d="([^"]*)"/.exec(html)?.[1] ?? "";
    // Two runs: Spring 2024 to Fall 2024, then Fall 2025 alone.
    expect(line.match(/M/g)).toHaveLength(2);
    expect(line.match(/L/g)).toHaveLength(1);
  });

  it("tips each term with its count, or says it has none", async () => {
    const html = await render();
    expect(html).toContain("<strong>Fall 2024</strong>1,234 students");
    expect(html).toContain(
      "<strong>Spring 2025</strong>Not offered or no count",
    );
  });

  it("cites the Registrar's report with a link", async () => {
    const html = await render();
    expect(html).toMatch(
      /<a href="https:\/\/github.com\/Madgrades\/madgrades-pdf-archive\/tree\/main\/dir"[^>]*>Departmental Instructional Report<\/a>/,
    );
  });

  it("has a table of every term for the table view", async () => {
    const html = await render();
    expect(html).toMatch(
      /<th scope="row"[^>]*>Fall 2025<\/th><td[^>]*>1,302<\/td>/,
    );
  });

  it("translates its copy", async () => {
    const html = await render(points, "zh-CN");
    expect(html).toContain("每学期选课人数");
  });
});
