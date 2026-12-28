import { describe, expect, it } from "vitest";
import type { Subject } from "../../domain/course/course.ts";
import { sitemapXml } from "./sitemap-xml.ts";

function subject(code: string, graded: number): [string, Subject] {
  return [
    code,
    { code, name: code, abbreviation: code, graded, averageGraded: 0, gpa: 3 },
  ];
}

describe("sitemapXml", () => {
  it("lists the fixed pages and every subject and course with grades", () => {
    const xml = sitemapXml(
      "https://staging.madgrades.com",
      new Map([subject("266", 100), subject("999", 0), subject("A&B", 5)]),
      ["gxsj", "abcd"],
      { labs: true, majorSlugs: undefined },
    );
    const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual([
      "https://staging.madgrades.com/",
      "https://staging.madgrades.com/about",
      "https://staging.madgrades.com/privacy",
      "https://staging.madgrades.com/terms-of-use",
      "https://staging.madgrades.com/whats-new",
      "https://staging.madgrades.com/labs",
      "https://staging.madgrades.com/ai",
      "https://staging.madgrades.com/search",
      "https://staging.madgrades.com/subjects",
      "https://staging.madgrades.com/instructors",
      "https://staging.madgrades.com/terms",
      "https://staging.madgrades.com/subjects/266/266",
      "https://staging.madgrades.com/subjects/A%26B/a-and-b",
      "https://staging.madgrades.com/courses/abcd",
      "https://staging.madgrades.com/courses/gxsj",
    ]);
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset /);
  });

  it("lists every major once launched, and /labs only while it has something", () => {
    const xml = sitemapXml("https://madgrades.com", new Map(), [], {
      labs: false,
      majorSlugs: ["zoology-bs", "biology-ba"],
    });
    const paths = [...xml.matchAll(/<loc>https:\/\/madgrades\.com([^<]*)</g)];
    expect(paths.map((m) => m[1]).slice(-3)).toEqual([
      "/majors",
      "/majors/biology-ba",
      "/majors/zoology-bs",
    ]);
    expect(xml).not.toContain("/labs<");
  });
});
