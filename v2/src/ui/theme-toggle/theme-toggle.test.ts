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
    expect(html).not.toContain("data-contrast-toggle");
  });

  it("renders the 3-way System / Light / Dark segmented pill and high-contrast toggle in the footer", async () => {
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
    expect(html).toContain("data-contrast-toggle");
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("High contrast");
  });

  it("translates the footer theme and high-contrast controls in Chinese", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("zh-CN", () =>
      container.renderToString(ThemeToggle, { props: { place: "footer" } }),
    );
    expect(html).toContain("跟随系统");
    expect(html).toContain("浅色");
    expect(html).toContain("深色");
    expect(html).toContain("高对比度");
  });
});
