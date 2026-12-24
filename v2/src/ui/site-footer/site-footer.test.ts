import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import type { Season } from "../../domain/season/season.ts";
import { withLocale, type RenderLocale } from "../../i18n/i18n.ts";
import type { ClassicLink } from "../../site/classic-link.ts";
import SiteFooter from "./site-footer.astro";

async function render(
  locale: RenderLocale,
  now: Date,
  season: Season = "none",
  seasonOn = true,
): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () =>
    container.renderToString(SiteFooter, {
      props: {
        updatedTerm: "Fall 2025",
        uptime: { kind: "up", percent: 99.9 },
        now,
        season,
        seasonOn,
      },
    }),
  );
}

describe("SiteFooter copyright", () => {
  it("ends at the year of the clock it is given", async () => {
    const html = await render("en", new Date("2031-03-01T12:00:00Z"));
    expect(html).toContain("© 2018–2031 Madgrades");
    expect(html).not.toContain("2,031");
  });

  it("follows the clock to the next year", async () => {
    const html = await render("en", new Date("2032-01-01T00:00:00Z"));
    expect(html).toContain("© 2018–2032 Madgrades");
  });

  it("is translated for Chinese visitors", async () => {
    const html = await render("zh-CN", new Date("2031-03-01T12:00:00Z"));
    expect(html).toContain("© 2018–2031 Madgrades 版权所有");
  });
});

describe("SiteFooter links", () => {
  it("keeps every link it had", async () => {
    const html = await render("en", new Date("2031-03-01T12:00:00Z"));
    for (const href of [
      "/search",
      "/subjects",
      "/instructors",
      "/terms",
      "/about",
      "/privacy",
      "/terms-of-use",
      "/ai",
      "https://api.madgrades.com",
      "/about#data",
      "https://keenant.com",
      "https://stats.uptimerobot.com/pZaStpJFAt",
    ]) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).toContain("Courses updated Fall 2025.");
    expect(html).toContain("Data may contain errors.");
    expect(html).toContain("github.com/Madgrades/madgrades.com/commit/");

    for (const externalHref of [
      "https://api.madgrades.com",
      "https://keenant.com",
      "https://stats.uptimerobot.com/pZaStpJFAt",
    ]) {
      expect(html).toMatch(
        new RegExp(
          `<a[^>]*href="${externalHref.replaceAll(".", "\\.")}"[^>]*target="_blank"[^>]*rel="noopener noreferrer"`,
        ),
      );
    }
    expect(html).toMatch(
      /<a[^>]*href="https:\/\/github\.com\/Madgrades\/madgrades\.com\/commit\/[^"]*"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
    );
  });

  it("heads its columns and includes the theme and timeframe switchers", async () => {
    const html = await render("en", new Date("2031-03-01T12:00:00Z"));
    for (const heading of [
      "Browse",
      "Madgrades",
      "Data",
      "Language",
      "Theme",
      "Timeframe",
    ]) {
      expect(html).toMatch(new RegExp(`<h2[^>]*>${heading}</h2>`));
    }
    expect(html).toContain("Use with AI");
    expect(html).toContain("Report translation");
    expect(html).toContain(
      "mailto:hello@madgrades.com?subject=Translation%20issue%20(en)",
    );
    expect(html).toContain('data-theme-choice="system"');
    expect(html).toContain('data-theme-choice="light"');
    expect(html).toContain('data-theme-choice="dark"');
    expect(html).toContain('data-timeframe-choice="all"');
    expect(html).toContain('data-timeframe-choice="5y"');
    expect(html).toContain('data-timeframe-choice="10y"');
    expect(html).not.toContain("data-seasonal-toggle");
  });

  it("links Labs while it has something and Majors once launched", async () => {
    async function links(props: { labs: boolean; majors: boolean }) {
      const container = await AstroContainer.create();
      const html = await container.renderToString(SiteFooter, {
        props: {
          updatedTerm: "Fall 2025",
          uptime: { kind: "up", percent: 99.9 },
          now: new Date("2031-03-01T12:00:00Z"),
          ...props,
        },
      });
      return ["/labs", "/majors"].filter((href) =>
        html.includes(`href="${href}"`),
      );
    }
    expect(await links({ labs: true, majors: false })).toEqual(["/labs"]);
    expect(await links({ labs: false, majors: true })).toEqual(["/majors"]);
  });

  it("renders a seasonal opt-out toggle only when a season is active", async () => {
    const now = new Date("2031-03-01T12:00:00Z");
    const winter = await render("en", now, "winter");
    expect(winter).toContain("data-seasonal-toggle");
    expect(winter).toContain("Snowfall");

    const spring = await render("en", now, "spring");
    expect(spring).toContain("Spring petals");

    const newYear = await render("en", now, "new-year");
    expect(newYear).toContain("New Year confetti");
  });

  it("renders the seasonal toggle unpressed when the season starts off", async () => {
    const now = new Date("2031-03-01T12:00:00Z");
    const off = await render("en", now, "winter", false);
    expect(off).toMatch(/data-seasonal-toggle[^>]*aria-pressed="false"/);

    const on = await render("en", now, "spring", true);
    expect(on).toMatch(/data-seasonal-toggle[^>]*aria-pressed="true"/);
  });
});

describe("SiteFooter's classic link", () => {
  async function renderWith(
    locale: RenderLocale,
    classic: ClassicLink | undefined,
  ): Promise<string> {
    const container = await AstroContainer.create();
    return withLocale(locale, () =>
      container.renderToString(SiteFooter, {
        props: {
          updatedTerm: "Fall 2025",
          uptime: { kind: "up", percent: 99.9 },
          now: new Date("2031-03-01T12:00:00Z"),
          classic,
        },
      }),
    );
  }

  it("links to classic Madgrades during the rollout", async () => {
    const html = await renderWith("en", {
      kind: "rollout",
      href: "/search?query=x&variant=classic",
    });
    expect(html).toMatch(
      /<a href="\/search\?query=x&amp;variant=classic" rel="nofollow" data-classic-choice[^>]*>\s*Use classic Madgrades\s*<\/a>/,
    );
  });

  it("opens the same page on madgrades.com in a new tab on the beta", async () => {
    const html = await renderWith("en", {
      kind: "beta",
      href: "https://madgrades.com/about",
    });
    expect(html).toMatch(
      /<a[^>]*href="https:\/\/madgrades\.com\/about"[^>]*target="_blank"[^>]*data-classic-choice/,
    );
  });

  it("is translated", async () => {
    expect(
      await renderWith("zh-CN", { kind: "rollout", href: "/?variant=classic" }),
    ).toContain("使用经典版 Madgrades");
    expect(
      await renderWith("es", { kind: "rollout", href: "/?variant=classic" }),
    ).toContain("Usar Madgrades clásico");
  });

  it("is absent outside the rollout", async () => {
    expect(await renderWith("en", undefined)).not.toContain(
      "data-classic-choice",
    );
  });
});
