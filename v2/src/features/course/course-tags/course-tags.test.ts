import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale } from "../../../i18n/i18n.ts";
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
  tied: false,
  students: 2394,
  academicYear: "2025-26",
  url: "https://uwmadison.box.com/s/example",
  archiveUrl:
    "https://github.com/Madgrades/madgrades-pdf-archive/blob/abc123/dapir/top-100/2025-26/2025-26_100_Largest_Courses.xlsx",
};
const line = {
  catalogCode: "COMP SCI 577",
  academicYear: "2026-27",
  archiveUrl:
    "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
  page: 811,
  designations: [
    {
      category: "Breadth",
      value: "Physical Science",
      someSections: false,
      slug: "breadth/physical-science",
    },
    {
      category: "Level",
      value: "Advanced",
      someSections: false,
      slug: undefined,
    },
    {
      category: "L&S Credit",
      value: "L&S Liberal Arts and Science",
      someSections: false,
      slug: undefined,
    },
    {
      category: "Honors",
      value: "Honors Optional (%)",
      someSections: true,
      slug: undefined,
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
      "<strong>#4</strong> at UW-Madison by fall and spring enrollment in 2025\u2060–\u206026",
    );
    expect(html).not.toContain("Tied");
    // What it counts sits under it, in words.
    expect(html).toContain(
      "Fall plus spring enrollment on the 10th day of classes, from UW-Madison&#39;s Data, Academic Planning and Institutional Research office. Summer isn&#39;t counted, and a student who takes the course both terms counts twice.",
    );
    expect(html).not.toContain("<details");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("<a ");
  });

  it("says a shared rank is a tie, with the same number for each course", async () => {
    // CHEM 345 and GEN BUS 360 enrolled the same number of students, so
    // DAPIR ranks both 30th and no course 31st.
    const container = await AstroContainer.create();
    const tied = { ...rank, rank: 30, tied: true };
    const html = await withLocale("en", () =>
      container.renderToString(EnrollmentRankTag, { props: { rank: tied } }),
    );
    expect(html).toContain(
      "Tied for <strong>#30</strong> at UW-Madison by fall and spring enrollment in 2025\u2060–\u206026",
    );
  });
});

describe("CourseTags", () => {
  it("is one labelled section: a heading, then a row for each tag shown", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseTags, { props: { rank, line, report } }),
    );
    expect(html).toMatch(/<h2[^>]*>Course details<\/h2>/);
    const labels = [...html.matchAll(/<dt>([^<]*)<\/dt>/g)].map((m) => m[1]);
    expect(labels).toEqual([
      "Size",
      "Breadth",
      "Level",
      "L&amp;S credit",
      "Honors",
    ]);
    // Each value on its own line, with the catalog's meaning under it.
    // A value the API names a list for links to it; the note stays text.
    expect(html).toContain(
      '<a class="course-tag-list" href="/search?designation=breadth%2Fphysical-science">Physical Science</a> <span class="course-tag-gloss">For students who started college before Summer 2026, and for many degrees</span>',
    );
    expect(html).toContain("<span>Advanced</span>");
    expect(html).toContain('href="https://gened.wisc.edu/"');
    expect(html).toContain("Honors Optional (%) (some sections)");
    expect(html).not.toContain("stat-badge");
    // The rank's row comes first; the disclaimer and source line come last.
    expect(
      html.indexOf("at UW-Madison by fall and spring enrollment"),
    ).toBeLessThan(html.indexOf("Physical Science"));
    expect(html.indexOf("</dl>")).toBeLessThan(html.indexOf("Not official"));
    expect(html.indexOf("Not official")).toBeLessThan(
      html.indexOf("source-attribution"),
    );
  });

  it("shows only the catalog's rows when the rank is off", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseTags, { props: { line, report } }),
    );
    expect([...html.matchAll(/<dt>/g)]).toHaveLength(4);
    expect(html).not.toContain(">Size<");
    expect(html).not.toContain("Size rank:");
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

  it("cites the catalog's page and UW's enrollment report on one source line", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseTags, { props: { rank, line, report } }),
    );
    expect(html.match(/class="source-attribution/g)).toHaveLength(1);
    expect(html).toContain(
      'href="/sources/guide/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf#page=811"',
    );
    expect(html).toContain(
      "This course&#39;s listing: 2026\u2060–\u206027 course catalog, page 811",
    );
    expect(html).toContain("Size rank: 2025\u2060–\u206026 enrollment report");
    // The notes cite the catalog's definitions pages, in the archived copy.
    expect(html).toContain(
      "What these tags mean: 2026\u2060–\u206027 course catalog, pages 4–6",
    );
    // Madgrades' archived copy, served by the site.
    expect(html).toContain('href="/sources/enrollment-report/2025-26.xlsx"');
    expect(html).not.toContain("DAPIR");
    // One report, naming both sources.
    expect(html.match(/Report a data issue/g)).toHaveLength(1);
    expect(html).toContain(
      encodeURIComponent(
        "Guide 2026-27 (p. 811): https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
      ),
    );
    expect(html).toContain(
      encodeURIComponent(
        `UW-Madison enrollment report, 100 largest courses 2025-26 (#4): ${rank.archiveUrl}`,
      ),
    );
    expect(html).not.toContain("—");
  });

  it("reads in a second language", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("zh-CN", () =>
      container.renderToString(CourseTags, { props: { rank, line, report } }),
    );
    expect(html).toMatch(/<h2[^>]*>课程详情<\/h2>/);
    expect(html).toContain("级别");
    expect(html).toContain(
      "本课程条目：2026\u2060–\u206027 课程目录，第 811 页",
    );
    expect(html).toContain("DARS");
  });

  it("cites the size rank alone when it is the only source", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseTags, { props: { rank, report } }),
    );
    expect(html).toContain("Size rank: 2025\u2060–\u206026 enrollment report");
    expect(html).not.toContain("data-catalog-tags");
    expect(html).not.toContain("Not official");
    expect([...html.matchAll(/<dt>/g)]).toHaveLength(1);
  });
});
