import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import type { MajorSummary } from "../../../domain/program/major.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import MajorsPage from "./majors-page.astro";

const major = (name: string, school: string, page?: number): MajorSummary => ({
  slug: name.toLowerCase().replace(/\W+/g, "-"),
  name,
  degree: "BS",
  school,
  page,
});

const majors = [
  major("Economics, BS", "College of Letters & Science"),
  major("Nursing, BS", "School of Nursing", 70),
  major("Nursing, BS", "School of Nursing", 72),
  major("Computer Sciences, BS", "College of Letters & Science"),
  major("Art, BS", "", 12),
  major("Art, BS", "", 40),
  major("Biology, BS", ""),
];

const render = (query = "") =>
  withLocale("en", async () => {
    const container = await AstroContainer.create();
    return container.renderToString(MajorsPage, {
      props: { majors, query },
    });
  });

describe("MajorsPage", () => {
  it("lists majors A to Z under letters in the shared directory chrome", async () => {
    const html = await render();
    expect(html).toContain("<h1");
    expect(html).toContain("7 majors");
    expect(html).toContain('action="/majors"');
    expect(html).toContain("data-local-filter");
    expect(html).toContain('href="#letter-A"');
    const order = ["Art, BS", "Biology, BS", "Computer Sciences", "Economics"];
    const at = order.map((name) => html.indexOf(name));
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("says which school offers a major, or its catalog page for a shared name", async () => {
    const html = await render();
    expect(html).toContain("College of Letters &amp; Science");
    expect(html).toContain("Course catalog, page 12");
    expect(html).toContain("Course catalog, page 40");
    // Biology's name is its own, and its school unknown: no line.
    expect(html).not.toMatch(/Biology, BS<\/span><span class="note/);
  });

  it("filters and marks for ?q=, typos included", async () => {
    const html = await render("computr");
    expect(html).toContain("1 matching major");
    expect(html).toMatch(/<mark[^>]*>Computer<\/mark> Sciences, BS/);
    expect(html).toMatch(/<li[^>]*data-local-item[^>]*hidden/);
  });

  it("matches and marks the school under the name", async () => {
    const html = await render("letters");
    expect(html).toContain("2 matching majors");
    expect(html).toMatch(/<mark[^>]*>Letters<\/mark> &amp; Science/);
  });

  it("tells apart majors with the same name and school by catalog page", async () => {
    const html = await render();
    expect(html).toContain("School of Nursing · Course catalog, page 70");
    expect(html).toContain("School of Nursing · Course catalog, page 72");
  });

  it("shows the empty line and hides the letters when nothing matches", async () => {
    const html = await render("zzzz");
    expect(html).toMatch(/<p[^>]*data-local-empty(?![^>]*hidden)[^>]*>/);
    expect(html).toMatch(/<nav[^>]*data-local-letters[^>]*hidden/);
  });
});
