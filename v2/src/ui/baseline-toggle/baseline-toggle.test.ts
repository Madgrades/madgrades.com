import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import BaselineToggle from "./baseline-toggle.astro";

async function render(props: {
  label: string;
  href: string;
  active: boolean;
  activeAriaLabel?: string;
}) {
  const container = await AstroContainer.create();
  return container.renderToString(BaselineToggle, { props });
}

describe("BaselineToggle", () => {
  it("renders a quiet link without aria-current or close icon when inactive", async () => {
    const html = await render({
      label: "Compare to COMP SCI",
      href: "/courses/gxsj/introduction-to-algorithms?baseline=subject",
      active: false,
    });
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?baseline=subject"',
    );
    expect(html).toContain("Compare to COMP SCI");
    expect(html).not.toContain('aria-current="true"');
    expect(html).not.toContain("<svg");
  });

  it("marks active state with aria-current, active class, optional label, and close icon", async () => {
    const html = await render({
      label: "Compare to COMP SCI",
      href: "/courses/gxsj/introduction-to-algorithms",
      active: true,
      activeAriaLabel: "Hide COMP SCI average",
    });
    expect(html).toContain('class="baseline-toggle active');
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('aria-label="Hide COMP SCI average"');
    expect(html).toContain("<svg");
  });
});
