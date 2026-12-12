import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale } from "../../../i18n/i18n.ts";
import CatalogTags from "./catalog-tags.astro";
import EnrollmentRankTag from "./enrollment-rank-tag.astro";

describe("EnrollmentRankTag", () => {
  it("names the rank and its year, and opens to a note citing UW's enrollment report", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(EnrollmentRankTag, {
        props: {
          rank: {
            rank: 4,
            students: 2394,
            academicYear: "2025-26",
            url: "https://uwmadison.box.com/s/example",
            archiveUrl: "https://example.org/dapir.xlsx",
          },
          report: {
            entityKind: "course",
            entityName: "PSYCH 202: Introduction to Psychology",
            entityCode: "ixjw",
            pagePath: "/courses/ixjw/introduction-to-psychology",
          },
        },
      }),
    );
    expect(html).toContain("<details");
    // Only the rank is bold, as StatBadge's numbers are.
    expect(html).toContain("<strong>#4</strong> at UW by enrollment (2025–26)");
    expect(html).toContain(
      "2,394 students were enrolled on the 10th day of class, fall and spring 2025–26 together.",
    );
    expect(html).toContain('href="https://uwmadison.box.com/s/example"');
    expect(html).toContain(
      "UW&#39;s official enrollment report, 2025–26 (Data, Academic Planning &amp; Institutional Research)",
    );
    expect(html).not.toContain("DAPIR");
    expect(html).toContain("differs from the counts of grades");
    expect(html).toContain('href="https://example.org/dapir.xlsx"');
    expect(html).toContain("Report a data issue");
    expect(html).not.toContain("—");
  });
});

describe("CatalogTags", () => {
  const report = {
    entityKind: "course",
    entityName: "COMP SCI 577: Introduction to Algorithms",
    entityCode: "gxsj",
    pagePath: "/courses/gxsj/introduction-to-algorithms",
  } as const;
  const line = {
    catalogCode: "COMP SCI 577",
    academicYear: "2026-27",
    url: "https://guide.wisc.edu/pdf/courses.pdf",
    archiveUrl: "https://example.org/courses.pdf",
    page: 811,
    designations: [
      { category: "Breadth", value: "Physical Science", someSections: false },
      { category: "Level", value: "Advanced", someSections: false },
      {
        category: "L&S Credit",
        value: "L&S Liberal Arts and Science",
        someSections: false,
      },
      {
        category: "Honors",
        value: "Honors Optional (%)",
        someSections: true,
      },
    ],
  };

  it("shows each label as a tag, in printed order, under the Guide's year", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CatalogTags, { props: { line, report } }),
    );
    expect(html).toContain("In the 2026–27 Guide");
    const tags = [
      ...html.matchAll(/<span class="stat-badge[^"]*"[^>]*>([^<]*)</g),
    ].map((m) => m[1]);
    expect(tags).toEqual([
      "Breadth: Physical Science",
      "Level: Advanced",
      "L&amp;S credit",
      "Honors Optional (%) (some sections)",
    ]);
  });

  it("cites the Guide's page and offers a data issue report naming it", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CatalogTags, { props: { line, report } }),
    );
    expect(html).toContain(
      'href="https://guide.wisc.edu/pdf/courses.pdf#page=811"',
    );
    expect(html).toContain("2026–27 Guide, page 811");
    expect(html).toContain("Report a data issue");
    expect(html).toContain(
      encodeURIComponent(
        "Guide 2026-27 (p. 811): https://example.org/courses.pdf",
      ),
    );
  });

  it("says once that the tags aren't official, linking the Guide and DARS", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CatalogTags, { props: { line, report } }),
    );
    expect(html.match(/Not official/g)).toHaveLength(1);
    expect(html).toContain(
      'href="https://guide.wisc.edu/search/?P=COMP%20SCI%20577"',
    );
    expect(html).toContain('href="https://registrar.wisc.edu/dars/"');
    expect(html).toContain("Degree Audit (DARS)");
    expect(html).not.toContain("decides");
  });

  it("reads in a second language, keeping the Guide's own labels", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("zh-CN", () =>
      container.renderToString(CatalogTags, { props: { line, report } }),
    );
    expect(html).toContain("级别：Advanced");
    expect(html).toContain("DARS");
  });
});
