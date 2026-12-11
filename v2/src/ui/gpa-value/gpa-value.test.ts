import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import GpaValue from "./gpa-value.astro";

async function render(props: Record<string, unknown>): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(GpaValue, {
    props,
    slots: { label: "All-time Avg GPA" },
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
});
