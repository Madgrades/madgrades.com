import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale } from "../../i18n/i18n.ts";
import ThemeToggle from "./theme-toggle.astro";

describe("ThemeToggle", () => {
  it("renders the icon toggle button in the header by default", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(ThemeToggle),
    );
    expect(html).toContain("data-theme-toggle");
    expect(html).toContain('aria-label="Switch to dark mode"');
    expect(html).not.toContain("data-theme-choice");
  });

  it("renders the 3-way System / Light / Dark segmented pill in the footer", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(ThemeToggle, { props: { place: "footer" } }),
    );
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Color theme"');
    expect(html).toContain('data-theme-choice="system"');
    expect(html).toContain('data-theme-choice="light"');
    expect(html).toContain('data-theme-choice="dark"');
    expect(html).toContain("System");
    expect(html).toContain("Light");
    expect(html).toContain("Dark");
  });

  it("translates the 3-way segmented pill in Chinese", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("zh-CN", () =>
      container.renderToString(ThemeToggle, { props: { place: "footer" } }),
    );
    expect(html).toContain("跟随系统");
    expect(html).toContain("浅色");
    expect(html).toContain("深色");
  });
});
