import { expect, test } from "@playwright/test";

// COMP SCI 577, in the e2e fixture (e2e/fixture/).
const algorithms = "gxsj";
const legacyAlgorithms = "1f36cc02-0eee-3fcf-be09-1ad17aecf83c";

// What a crawler or an AI assistant gets with plain HTTP: no browser, no
// JavaScript (llms.txt, docs/DEPLOYMENT.md "Crawlers").
test.describe("crawlers", { tag: "@journey:crawlers" }, () => {
  test("robots.txt lets crawlers in and names the sitemap", async ({
    request,
  }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("User-agent: OAI-SearchBot");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Disallow: /instructors/");
    expect(robots).toMatch(
      /^User-agent: GPTBot\n(User-agent: .+\n)*Disallow: \/$/m,
    );
    expect(robots).toContain("ai-train=no");
    const sitemap = /^Sitemap: (.+)$/m.exec(robots)?.[1] ?? "";
    const xml = await (await request.get(new URL(sitemap).pathname)).text();
    expect(xml).toContain("/subjects/266/computer-sciences</loc>");
    expect(xml).toContain("/ai</loc>");
  });

  test("traffic-advice lets Chrome's prefetch proxy prefetch pages", async ({
    request,
  }) => {
    const response = await request.get("/.well-known/traffic-advice");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe(
      "application/trafficadvice+json",
    );
    expect(await response.json()).toEqual([
      { user_agent: "prefetch-proxy", fraction: 1 },
    ]);
  });

  test("llms.txt describes the site", async ({ request }) => {
    const response = await request.get("/llms.txt");
    expect(response.headers()["content-type"]).toContain("text/markdown");
    expect(await response.text()).toMatch(/^# Madgrades\n/);
  });

  test("a course page has its grades in a table and links its markdown", async ({
    request,
  }) => {
    const html = await (
      await request.get(`/courses/${algorithms}`, {
        headers: { "user-agent": "curl/8.5.0", accept: "*/*" },
      })
    ).text();
    expect(html).toMatch(/<th scope="col"[^>]*>Grade<\/th>/);
    expect(html).toContain('"@type":"Course"');
    expect(html).toContain(
      `<link rel="alternate" type="text/markdown" href="/courses/${algorithms}.md">`,
    );
  });

  test("course, instructor and subject pages come as markdown", async ({
    request,
  }) => {
    const course = await request.get(`/courses/${algorithms}.md`);
    expect(course.headers()["content-type"]).toContain("text/markdown");
    const markdown = await course.text();
    expect(markdown).toMatch(/^# COMP SCI 577: Introduction to Algorithms\n/);
    expect(markdown).toContain("| Grade | Students | Share |");
    const instructor =
      /\]\(https:\/\/madgrades\.com(\/instructors\/[^)]+)\)/.exec(
        markdown,
      )?.[1];
    expect(instructor).toBeDefined();
    const person = await request.get(`${instructor ?? ""}.md`);
    expect(await person.text()).toContain("- Average GPA: ");
    const subject = await request.get("/subjects/266.md");
    const subjectMarkdown = await subject.text();
    expect(subjectMarkdown).toMatch(/^# Computer Sciences \(COMP SCI\)\n/);
    // Each copy cites the Registrar as its page does.
    expect(markdown).toContain("\n## Sources\n\n- Calculation: (");
    expect(subjectMarkdown).toContain(
      "- Sources and calculation: https://madgrades.com/subjects/266/computer-sciences#sources",
    );
    expect(subjectMarkdown).toMatch(
      /\| Spring 2026 \| https:\/\/madgrades\.com\/sources\/pdf\/1264\.pdf \| https:\/\/github\.com\/Madgrades\/madgrades-course-data\/[^ ]+1264\.csv \|/,
    );
  });

  test("Accept: text/markdown gets markdown at the page's URL, never shared", async ({
    request,
  }) => {
    const response = await request.get(`/courses/${algorithms}`, {
      headers: { accept: "text/markdown" },
    });
    expect(response.headers()["content-type"]).toContain("text/markdown");
    expect(response.headers()["cache-control"]).toBe("private, no-store");
  });

  test("a legacy course ID's markdown moves to the current ID's", async ({
    request,
  }) => {
    const response = await request.get(`/courses/${legacyAlgorithms}.md`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(`/courses/${algorithms}.md`);
  });

  test("dynamic OG preview PNGs return valid 1200x630 images and 404 on invalid codes", async ({
    request,
  }) => {
    for (const path of [
      `/og/courses/${algorithms}.png`,
      "/og/subjects/266.png",
      "/og/shortlist.png",
    ]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/png");
      expect(response.headers()["cache-control"]).toBe("public, max-age=86400");
      const body = await response.body();
      expect(body.subarray(0, 8)).toEqual(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      );
      expect(body.readUInt32BE(16)).toBe(1200);
      expect(body.readUInt32BE(20)).toBe(630);
    }

    expect((await request.get("/og/courses/invalid-code.png")).status()).toBe(
      404,
    );
    expect((await request.get("/og/subjects/999999.png")).status()).toBe(404);
  });

  test("course and subject pages expose clean titles and OG image meta tags", async ({
    request,
  }) => {
    const courseHtml = await (
      await request.get(`/courses/${algorithms}`)
    ).text();
    expect(courseHtml).toContain(
      "<title>Introduction to Algorithms (COMP SCI 577) - Madgrades</title>",
    );
    expect(courseHtml).toContain(
      `<meta property="og:image" content="https://madgrades.com/og/courses/${algorithms}.png">`,
    );
    expect(courseHtml).toContain(
      '<meta property="og:image:width" content="1200">',
    );
    expect(courseHtml).toContain(
      '<meta property="og:image:height" content="630">',
    );
    expect(courseHtml).toContain(
      '<meta name="twitter:card" content="summary_large_image">',
    );
    expect(courseHtml).toContain(
      `<meta name="twitter:image" content="https://madgrades.com/og/courses/${algorithms}.png">`,
    );

    const subjectHtml = await (
      await request.get("/subjects/266/computer-sciences")
    ).text();
    expect(subjectHtml).toContain(
      "<title>Computer Sciences - Madgrades</title>",
    );
    expect(subjectHtml).toContain(
      '<link rel="canonical" href="https://madgrades.com/subjects/266/computer-sciences">',
    );
    expect(subjectHtml).toContain(
      '<meta property="og:url" content="https://madgrades.com/subjects/266/computer-sciences">',
    );
    expect(subjectHtml).toContain(
      '<meta property="og:image" content="https://madgrades.com/og/subjects/266.png">',
    );
  });
});
