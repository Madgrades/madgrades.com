import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale } from "../../../i18n/i18n.ts";
import CatalogTags from "./catalog-tags.astro";
import CourseTags from "./course-tags.astro";
import EnrollmentRankTag from "./enrollment-rank-tag.astro";

const report = {
  entityKind: "course",
  entityName: "COMP SCI 577: Introduction to Algorithms",
  entityCode: "gxsj",
  pagePath: "/courses/gxsj/introduction-to-algorithms",
} as const;
const rank = {
  rank: 4,
  students: 2394,
  academicYear: "2025-26",
  url: "https://uwmadison.box.com/s/example",
  archiveUrl:
    "https://github.com/Madgrades/madgrades-pdf-archive/blob/abc123/dapir/top-100/2025-26/2025-26_100_Largest_Courses.xlsx",
};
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

describe("EnrollmentRankTag", () => {
  it("names the rank and its year as plain text, with nothing to click", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(EnrollmentRankTag, { props: { rank } }),
    );
    // Only the rank is bold, as StatBadge's numbers are.
    expect(html).toContain(
      "<strong>#4</strong> at UW by enrollment in 2025\u2060–\u206026",
    );
    expect(html).not.toContain("<details");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("<a ");
  });
});

describe("CatalogTags", () => {
  it("shows each label as a tag, in printed order", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CatalogTags, { props: { line } }),
    );
    const tags = [
      ...html.matchAll(/<span class="stat-badge[^"]*"[^>]*>([^<]*)</g),
    ].map((m) => m[1]);
    expect(tags).toEqual([
      "Breadth: Physical Science",
      "Level: Advanced",
      "Counts as liberal arts and science credit in L&amp;S (Letters &amp; Science)",
      "Honors Optional (%) (some sections)",
    ]);
  });

  it("reads in a second language, keeping the Guide's own labels", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("zh-CN", () =>
      container.renderToString(CatalogTags, { props: { line } }),
    );
    expect(html).toContain("级别：Advanced");
  });
});

describe("CourseTags", () => {
  it("is one labelled section: a heading, then a row for each tag shown", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseTags, { props: { rank, line, report } }),
    );
    expect(html).toContain("<h2>Course details</h2>");
    const labels = [...html.matchAll(/<dt>([^<]*)<\/dt>/g)].map((m) => m[1]);
    expect(labels).toEqual(["Size", "In UW&#39;s 2026\u2060–\u206027 course catalog"]);
    // The rank's row comes first; the disclaimer and source line come last.
    expect(html.indexOf("at UW by enrollment")).toBeLessThan(
      html.indexOf("Breadth: Physical Science"),
    );
    expect(html.indexOf("</dl>")).toBeLessThan(html.indexOf("Not official"));
    expect(html.indexOf("Not official")).toBeLessThan(
      html.indexOf("source-attribution"),
    );
  });

  it("shows only the Guide's row when the rank is off", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseTags, { props: { line, report } }),
    );
    expect([...html.matchAll(/<dt>/g)]).toHaveLength(1);
    expect(html).not.toContain("Size");
    expect(html).not.toContain("Rank:");
  });

  it("says once that the tags aren't official, linking the Guide and DARS", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseTags, { props: { line, report } }),
    );
    expect(html.match(/Not official/g)).toHaveLength(1);
    expect(html).toContain(
      'href="https://guide.wisc.edu/search/?P=COMP%20SCI%20577"',
    );
    expect(html).toContain('href="https://registrar.wisc.edu/dars/"');
    expect(html).toContain("Degree Audit (DARS)");
    expect(html).not.toContain("decides");
  });

  it("cites the Guide's page and UW's enrollment report on one source line", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseTags, { props: { rank, line, report } }),
    );
    expect(html.match(/class="source-attribution/g)).toHaveLength(1);
    expect(html).toContain(
      'href="https://guide.wisc.edu/pdf/courses.pdf#page=811"',
    );
    expect(html).toContain("UW&#39;s 2026\u2060–\u206027 course catalog, page 811");
    expect(html).toContain("Rank: UW enrollment report, 2025\u2060–\u206026");
    // Madgrades' archived copy, served by the site.
    expect(html).toContain('href="/sources/enrollment-report/2025-26.xlsx"');
    expect(html).not.toContain("DAPIR");
    // One report, naming both sources.
    expect(html.match(/Report a data issue/g)).toHaveLength(1);
    expect(html).toContain(
      encodeURIComponent(
        "Guide 2026-27 (p. 811): https://example.org/courses.pdf",
      ),
    );
    expect(html).toContain(
      encodeURIComponent(
        `UW enrollment report, 100 largest courses 2025-26 (#4): ${rank.archiveUrl}`,
      ),
    );
    expect(html).not.toContain("—");
  });

  it("reads in a second language", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("zh-CN", () =>
      container.renderToString(CourseTags, { props: { rank, line, report } }),
    );
    expect(html).toContain("<h2>课程详情</h2>");
    expect(html).toContain("UW 2026\u2060–\u206027 课程目录中");
    expect(html).toContain("DARS");
  });

  it("drops the 'Rank:' prefix when the rank is the only source", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseTags, { props: { rank, report } }),
    );
    expect(html).toContain("UW enrollment report, 2025\u2060–\u206026");
    expect(html).not.toContain("Rank:");
    expect(html).not.toContain("data-catalog-tags");
    expect(html).not.toContain("Not official");
    expect([...html.matchAll(/<dt>/g)]).toHaveLength(1);
  });
});
