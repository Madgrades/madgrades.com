import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { IconName } from "./icon-name.ts";
import Icon from "./icon.astro";

const addedIcons: readonly IconName[] = [
  "calendar",
  "user",
  "reset",
  "flag",
  "dots",
  "table",
  "columns",
  "cards",
  "award",
  "hash",
  "layers",
];

describe("Icon", () => {
  it.each(addedIcons)(
    "renders decorative %s icon as inline SVG with aria-hidden",
    async (name) => {
      const container = await AstroContainer.create();
      const html = await container.renderToString(Icon, {
        props: { name, size: 16 },
      });
      expect(html).toContain("<svg");
      expect(html).toContain('aria-hidden="true"');
      expect(html).not.toContain('role="img"');
      expect(html).toMatch(/<(?:path|circle|rect)/);
    },
  );

  it("renders a labeled icon with role=img and aria-label", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Icon, {
      props: { name: "calendar", label: "Calendar" },
    });
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Calendar"');
    expect(html).not.toContain('aria-hidden="true"');
  });
});
