import { ApiTiming } from "../../api/server/api-timing.ts";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../i18n/i18n.ts";
import { termName } from "../../i18n/term-name.ts";
import { instructorData } from "../../site/machine-readable/structured-data.ts";
import PageLayout from "./page-layout.astro";
import { noFlags } from "../../site/flags/flag-evaluation.ts";

async function render(
  locale: RenderLocale,
  extra: Record<string, unknown> = {},
): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () =>
    container.renderToString(PageLayout, {
      partial: false,
      request: new Request("http://localhost:4321/search?query=calc"),
      locals: { look: "parity", apiTiming: new ApiTiming(), flags: noFlags },
      props: {
        title: "COMP SCI 577",
        description: "",
        active: "courses",
        headerSearch: false,
        chrome: {
          search: { subjects: {}, labels: {} as never },
          updatedTerm: termName({ season: "fall", year: 2025 }),
          uptime: { kind: "up", percent: 99.9 },
          now: new Date("2026-06-15T12:00:00Z"),
        },
        ...extra,
      },
    }),
  );
}

describe("PageLayout in Simplified Chinese", () => {
  it("renders the frame in Chinese with the right lang", async () => {
    const html = await render("zh-CN");
    expect(html).toContain('<html lang="zh-CN"');
    expect(html).toMatch(/>\s*课程\s*</);
    expect(html).toContain("课程数据更新至2025年秋季。");
    expect(html).toContain("在线率 99.9%");
    // Course data stays as it is.
    expect(html).toContain("<title>COMP SCI 577 - Madgrades</title>");
  });

  it("offers English as a link back to the same page", async () => {
    const html = await render("zh-CN");
    expect(html).toContain(
      'href="/lang?to=en&amp;back=%2Fsearch%3Fquery%3Dcalc"',
    );
    expect(html).toMatch(
      /<span[^>]*lang="zh-CN"[^>]*aria-current="true"[^>]*>\s*简体中文/,
    );
  });

  it("keeps English for English visitors", async () => {
    const html = await render("en");
    expect(html).toContain('<html lang="en"');
    expect(html).toContain("Courses updated Fall 2025.");
    expect(html).toContain('href="/lang?to=zh-CN&amp;back=');
  });

  it("keeps each render in its own language when they overlap", async () => {
    const [zh, en, zh2] = await Promise.all([
      render("zh-CN"),
      render("en"),
      render("zh-CN"),
    ]);
    expect(zh).toContain('<html lang="zh-CN"');
    expect(zh).not.toContain("Courses updated");
    expect(en).toContain("Courses updated Fall 2025.");
    expect(en).not.toContain("课程数据");
    expect(zh2).toContain("课程数据更新至2025年秋季。");
  });
});

describe("PageLayout for crawlers and assistants", () => {
  it("links the canonical page on madgrades.com", async () => {
    const html = await render("en");
    expect(html).toContain(
      '<link rel="canonical" href="https://madgrades.com/search">',
    );
  });

  it("adds the page's JSON-LD after the site's, each valid JSON", async () => {
    const html = await render("en", {
      structuredData: [instructorData({ path: "/instructors/7", name: "A B" })],
    });
    const scripts = [
      ...html.matchAll(
        /<script type="application\/ld\+json">([^<]*)<\/script>/g,
      ),
    ].map((m) => JSON.parse(m[1] ?? "") as Record<string, unknown>);
    expect(scripts.map((s) => s["@type"])).toEqual(["WebSite", "Person"]);
  });

  it("advertises the markdown version only when the page has one", async () => {
    expect(await render("en")).not.toContain("text/markdown");
    expect(await render("en", { markdownPath: "/courses/x.md" })).toContain(
      '<link rel="alternate" type="text/markdown" href="/courses/x.md">',
    );
  });

  it("colours the browser bar like the page in each theme", async () => {
    const html = await render("en");
    expect(html).toMatch(
      /<meta name="theme-color" content="#f7f5f0" media="\(prefers-color-scheme: light\)"/,
    );
    expect(html).toMatch(
      /<meta name="theme-color" content="#14120f" media="\(prefers-color-scheme: dark\)"/,
    );
    expect(html).toContain('data-light-more="#ffffff"');
    expect(html).toContain('data-dark-more="#000000"');
    expect(html).toContain("viewport-fit=cover");
  });

  it("initializes high-contrast preference before first paint", async () => {
    const html = await render("en");
    expect(html).toContain('const contrastKey = "madgrades-contrast"');
    expect(html).toContain('matchMedia("(prefers-contrast: more)")');
    expect(html).toContain("document.documentElement.dataset.contrast");
  });

  it("preloads the Latin Source Serif 4 variable woff2 font", async () => {
    const html = await render("en");
    expect(html).toMatch(
      /<link rel="preload" as="font" type="font\/woff2" href="[^"]*source-serif-4-latin-wght-normal[^"]*\.woff2" crossorigin/,
    );
  });

  it("emits Open Graph and Twitter card image tags when ogImagePath is set", async () => {
    const withoutOg = await render("en");
    expect(withoutOg).not.toContain('property="og:image"');
    expect(withoutOg).not.toContain('name="twitter:card"');

    const withOg = await render("en", { ogImagePath: "/og/courses/gxsj.png" });
    expect(withOg).toContain(
      '<meta property="og:image" content="https://madgrades.com/og/courses/gxsj.png">',
    );
    expect(withOg).toContain('<meta property="og:image:width" content="1200">');
    expect(withOg).toContain('<meta property="og:image:height" content="630">');
    expect(withOg).toContain(
      '<meta name="twitter:card" content="summary_large_image">',
    );
    expect(withOg).toContain(
      '<meta name="twitter:image" content="https://madgrades.com/og/courses/gxsj.png">',
    );
  });
});

describe("PageLayout first paint", () => {
  it("holds first paint until the main content is parsed", async () => {
    const html = await render("en");
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head).toMatch(
      /<link rel="expect" href="#page-end" blocking="render"/,
    );
    // The target follows the footer, so the page paints whole.
    expect(html).toMatch(/<\/footer>\s*<span id="page-end" hidden/);
  });
});
