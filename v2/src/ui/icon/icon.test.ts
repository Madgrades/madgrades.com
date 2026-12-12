import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import {
  iconMarkup,
  iconSpriteMarkup,
  iconUseMarkup,
  spriteIconNames,
} from "./icon-markup.ts";
import type { IconName } from "../primitives/icon/icon-name.ts";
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

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (fullPath.endsWith(".astro") || fullPath.endsWith(".tsx")) {
      results.push(fullPath);
    }
  }
  return results;
}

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

  it("ensures every anchor rendering the external icon opens in a new tab", () => {
    const srcDir = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "../..",
    );
    const violations: string[] = [];
    let checked = 0;
    for (const file of collectSourceFiles(srcDir)) {
      const content = readFileSync(file, "utf8");
      const anchorRe = /<a\b[^>]*>[\s\S]*?<\/a>/g;
      let match: RegExpExecArray | null;
      while ((match = anchorRe.exec(content)) !== null) {
        const tag = match[0];
        if (!tag.includes('name="external"')) {
          continue;
        }
        checked += 1;
        const hasTargetBlank = tag.includes('target="_blank"');
        const hasNoopener = tag.includes('rel="noopener noreferrer"');
        if (!hasTargetBlank || !hasNoopener) {
          const line = content.slice(0, match.index).split("\n").length;
          violations.push(`${path.relative(srcDir, file)}:${String(line)}`);
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });

  it.each(spriteIconNames)(
    "draws the %s sprite icon by reference to the same shapes",
    (name) => {
      const sprite = iconSpriteMarkup().html;
      const use = iconUseMarkup(name, 13).html;
      const id = /<use href="#([^"]+)"\/>/.exec(use)?.[1];
      expect(id).toBeDefined();
      const symbol = new RegExp(
        `<symbol id="${id ?? ""}" viewBox="0 0 24 24">(.*?)</symbol>`,
      ).exec(sprite)?.[1];
      const inline = /<svg[^>]*>(.*)<\/svg>/.exec(iconMarkup(name, 13).html);
      expect(symbol).toBe(inline?.[1]);
      expect(use).toContain('aria-hidden="true"');
      expect(sprite).toMatch(/^<svg style="display:none">/);
    },
  );
});
