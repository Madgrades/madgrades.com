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
    expect(xml).toContain("/subjects/266</loc>");
    expect(xml).toContain("/ai</loc>");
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
    expect(await subject.text()).toMatch(/^# Computer Sciences \(COMP SCI\)\n/);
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
});
