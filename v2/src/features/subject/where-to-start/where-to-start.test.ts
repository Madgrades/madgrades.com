import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import type { GuideCitation } from "../../../domain/prerequisites/guide-requisites.ts";
import WhereToStart from "./where-to-start.astro";

const source: GuideCitation = {
  academicYear: "2026-27",
  archiveUrl:
    "https://github.com/Madgrades/madgrades-pdf-archive/blob/3390783/catalog/2026-27-spring/courses.pdf",
  page: undefined,
};

async function render(
  citation: GuideCitation | undefined,
  laterSemesters = false,
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(WhereToStart, {
    props: {
      laterSemesters,
      source: citation,
      report: {
        entityName: "COMP SCI: Computer Sciences",
        entityCode: "266",
        pagePath: "/subjects/266/computer-sciences",
      },
    },
    slots: { default: '<div class="rows">MATH 340</div>' },
  });
}

describe("WhereToStart", () => {
  it("says which courses these are, above them", async () => {
    const html = await render(source);
    expect(html).toContain(
      "Some first courses here, picked by how many other courses build on them or how many students took them last year. Others may be open to you too.",
    );
    expect(html.indexOf("Some first courses here")).toBeLessThan(
      html.indexOf("MATH 340"),
    );
  });

  it("points a student who knows a listed language to later courses, promising no test", async () => {
    const line =
      "Already know a language listed here? Ask the department about placement into a later course.";
    expect(await render(source, true)).toContain(line);
    expect(await render(source)).not.toContain("Already know");
  });

  it("cites the catalog edition by its archived copy, with Report a data issue", async () => {
    const html = await render(source);
    expect(html).toContain(
      "Course requisites: 2026\u2060–\u206027 course catalog",
    );
    // The Guide no longer serves its own PDFs: the copy is the one link.
    expect(html).not.toContain("guide.wisc.edu/pdf");
    expect(html).toContain("Report a data issue");
    expect(html).toContain("registrar.wisc.edu/dars");
    expect(html).toContain("advising.wisc.edu/find-an-advisor");
  });

  it("says it isn't official in the other labs' small muted text, with no box", async () => {
    const html = await render(source);
    expect(html).toMatch(/<p class="wts-notice"[^>]*>\s*Not official\./);
    const rule = /\.wts-notice\{([^}]*)\}/.exec(html)?.[1] ?? "";
    expect(rule).toContain("color:var(--color-text-muted)");
    expect(rule).not.toMatch(/background|border/);
  });

  it("opens a saved Guide release asset on this site", async () => {
    const sha =
      "1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c";
    const html = await render({
      ...source,
      archiveUrl: `https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/${sha}.pdf`,
    });
    expect(html).toContain(`href="/sources/guide/${sha}.pdf"`);
  });
});
