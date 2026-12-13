import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import type { GuideCitation } from "../../../domain/prerequisites/prerequisites-view.ts";
import WhereToStart from "./where-to-start.astro";

const source: GuideCitation = {
  academicYear: "2026-27",
  pdfUrl:
    "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
  archiveUrl:
    "https://github.com/Madgrades/madgrades-pdf-archive/blob/3390783/catalog/2026-27-spring/courses.pdf",
  page: undefined,
};

async function render(citation: GuideCitation | undefined): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(WhereToStart, {
    props: {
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
  it("says how the rows are ranked, above them", async () => {
    const html = await render(source);
    expect(html).toContain(
      "ranked by how many other courses list them as a requisite or as one option",
    );
    expect(html.indexOf("ranked by")).toBeLessThan(html.indexOf("MATH 340"));
  });

  it("cites the catalog edition by its archived copy, with Report a data issue", async () => {
    const html = await render(source);
    expect(html).toContain("UW&#39;s 2026\u2060–\u206027 course catalog");
    // The Guide no longer serves its own PDFs: the copy is the one link.
    expect(html).not.toContain("guide.wisc.edu/pdf");
    expect(html).toContain("Report a data issue");
    expect(html).toContain("registrar.wisc.edu/dars");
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
