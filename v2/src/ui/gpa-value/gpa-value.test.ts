import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import GpaValue from "./gpa-value.astro";

async function render(
  props: Record<string, unknown>,
  slots: Record<string, string> = {},
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(GpaValue, {
    props,
    slots: { label: "All-time Avg GPA", ...slots },
  });
}

describe("GpaValue", () => {
  it("prints the GPA to two places with a dagger linking to its sources", async () => {
    const html = await render({ gpa: 3.2739, sourcesHref: "#sources" });
    expect(html).toContain(">3.27</span>");
    expect(html).toMatch(/<a class="gpa-footnote[^"]*" href="#sources"/);
    expect(html).toContain("†");
    expect(html).toContain('aria-label="View GPA calculation and sources"');
  });

  it("marks the number with its sources target for the live canaries", async () => {
    const html = await render({
      gpa: 2.875,
      sourcesHref: "/courses/herh?range=5y#sources",
    });
    expect(html).toMatch(
      /<span[^>]*class="numeral big[^"]*"[^>]*data-sources="\/courses\/herh\?range=5y#sources"/,
    );
  });

  it("keeps the label beside the dagger and the letter-scale hint below", async () => {
    const html = await render({ gpa: 3.5, sourcesHref: "#sources" });
    const label = html.indexOf("All-time Avg GPA");
    const dagger = html.indexOf("†");
    const scale = html.indexOf("gpa-scale");
    expect(label).toBeGreaterThan(-1);
    expect(label).toBeLessThan(dagger);
    expect(dagger).toBeLessThan(scale);
  });

  it("renders as a paragraph when asked", async () => {
    const html = await render({ gpa: 3.5, sourcesHref: "#sources", as: "p" });
    expect(html).toMatch(/<p class="gpa-value/);
  });

  it("names whose grades they are above the label when given a scope", async () => {
    const html = await render(
      { gpa: 3.28, sourcesHref: "#sources-selection" },
      { scope: "FLORIAN HEIMERL" },
    );
    expect(html).toMatch(/<span class="gpa-scope[^"]*">FLORIAN HEIMERL<\/span>/);
    expect(html.indexOf("FLORIAN HEIMERL")).toBeLessThan(
      html.indexOf("All-time Avg GPA"),
    );
  });

  it("leaves out the scope line without one", async () => {
    const html = await render({ gpa: 3.28, sourcesHref: "#sources" });
    expect(html).not.toContain("gpa-scope");
  });

  it("takes a dagger label naming the GPA when a page shows several", async () => {
    const html = await render({
      gpa: 3.28,
      sourcesHref: "#sources-course-1",
      footnoteLabel: "View the GPA calculation for Programming III",
    });
    expect(html).toContain(
      'aria-label="View the GPA calculation for Programming III"',
    );
  });

  it("sets the number inline beside a smaller label when compact", async () => {
    const html = await render({
      gpa: 3.28,
      sourcesHref: "#sources",
      size: "compact",
    });
    expect(html).toMatch(/class="gpa-value gpa compact/);
  });
});
