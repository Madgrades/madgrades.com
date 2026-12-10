import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import SectionHeader from "./section-header.astro";

describe("SectionHeader", () => {
  it("renders title, subtitle, and trailing action link", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SectionHeader, {
      props: {
        title: "Browse by subject",
        subtitle: "Most graded departments at UW-Madison",
        action: { label: "All 212 subjects", href: "/explore/subjects" },
      },
    });
    expect(html).toContain("<h2");
    expect(html).toContain("Browse by subject");
    expect(html).toContain("Most graded departments at UW-Madison");
    expect(html).toContain('href="/explore/subjects"');
    expect(html).toContain("All 212 subjects");
  });

  it("renders a linked title when titleHref is provided and omits absent optional parts", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(SectionHeader, {
      props: {
        title: "Offered Fall 2026",
        titleHref: "/terms/fall-2026",
      },
    });
    expect(html).toContain('href="/terms/fall-2026"');
    expect(html).toContain("Offered Fall 2026");
    expect(html).not.toContain('class="subtitle"');
    expect(html).not.toContain('class="action"');
  });
});
