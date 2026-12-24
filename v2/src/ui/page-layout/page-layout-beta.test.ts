import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it, vi } from "vitest";
import { ApiTiming } from "../../api/server/api-timing.ts";
import { termName } from "../../i18n/term-name.ts";
import PageLayout from "./page-layout.astro";
import { noFlags, type FlagState } from "../../site/flags/flag-evaluation.ts";

const env = vi.hoisted((): { siteOrigin: string } => ({
  siteOrigin: "https://beta.madgrades.com",
}));

vi.mock("astro:env/server", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  get SITE_ORIGIN() {
    return env.siteOrigin;
  },
}));

const bannerPattern =
  /<aside[^>]*class="[^"]*beta-banner[^"]*"[^>]*data-beta-banner/;
const noindexPattern = /<meta name="robots" content="noindex"/;

// Behind the proxy the request reaches Astro on localhost, so the request
// URL here is what production sees; the Host header must not matter.
async function render(
  siteOrigin: string,
  path = "/",
  flags: FlagState = noFlags,
): Promise<string> {
  env.siteOrigin = siteOrigin;
  const container = await AstroContainer.create();
  return container.renderToString(PageLayout, {
    partial: false,
    request: new Request(new URL(path, "http://localhost:8080"), {
      headers: { host: "beta.madgrades.com" },
    }),
    locals: { look: "parity", apiTiming: new ApiTiming(), flags },
    props: {
      title: "Home",
      description: "",
      active: undefined,
      headerSearch: false,
      chrome: {
        search: { subjects: {}, labels: {} as never },
        updatedTerm: termName({ season: "fall", year: 2025 }),
        uptime: { kind: "up", percent: 99.9 },
        now: new Date("2026-06-15T12:00:00Z"),
      },
    },
  });
}

describe("PageLayout's beta preview", () => {
  it("shows the beta bar and noindex when the site origin is beta.madgrades.com", async () => {
    const html = await render("https://beta.madgrades.com", "/about");
    expect(html).toMatch(bannerPattern);
    expect(html).toMatch(/<dialog[^>]*data-welcome/);
    expect(html).toMatch(noindexPattern);
    expect(html).toContain('href="https://madgrades.com/about"');
  });

  it("shows neither on staging or production", async () => {
    for (const origin of [
      "https://staging.madgrades.com",
      "https://madgrades.com",
    ]) {
      const html = await render(origin);
      expect(html).not.toContain("data-beta-banner");
      expect(html).not.toContain("data-welcome");
      expect(html).not.toMatch(noindexPattern);
    }
  });

  it("counts the visitor's own flags in the footer and keeps their pages unindexed", async () => {
    const labs: FlagState = {
      on: new Set(["a", "b"]),
      optedIn: ["a", "b"],
      owner: undefined,
    };
    const pill =
      /<footer[^>]*class="[^"]*site-footer[\s\S]*<a[^>]*href="\/labs"[^>]*data-experiments-on[^>]*>\s*Labs · 2 on\s*<\/a>[\s\S]*<\/footer>/;
    const beta = await render("https://beta.madgrades.com", "/", labs);
    expect(beta).toMatch(pill);
    // Nothing in the header: it looks the same with Labs on or off.
    expect(beta.slice(0, beta.indexOf("</header>"))).not.toContain("Labs");
    const production = await render("https://madgrades.com", "/", labs);
    expect(production).toMatch(/data-rollout-banner/);
    expect(production).toMatch(pill);
    expect(production).toMatch(noindexPattern);
    const owner = await render("http://localhost:4321", "/", {
      ...labs,
      optedIn: ["a"],
      owner: { names: ["a"], expires: 0 },
    });
    expect(owner).not.toContain("beta-banner");
    expect(owner).toMatch(
      /href="\/flags"[^>]*data-experiments-on[^>]*>\s*Labs · 1 on\s*</,
    );
  });

  it("shows no Labs count to a visitor with none on", async () => {
    const html = await render("https://madgrades.com", "/");
    expect(html).not.toContain("data-experiments-on");
  });

  it("shows both for ?beta=1 on a local server", async () => {
    const html = await render("http://localhost:4321", "/?beta=1");
    expect(html).toMatch(bannerPattern);
    expect(html).toMatch(noindexPattern);
  });

  it("keeps the beta invite's campaign tags out of the classic and print links", async () => {
    const html = await render(
      "https://beta.madgrades.com",
      "/about?utm_source=madgrades.com&utm_medium=beta_invite",
    );
    expect(html).toContain('href="https://madgrades.com/about"');
    expect(html).toMatch(
      /class="print-url"[^>]*>https:\/\/madgrades\.com\/about</,
    );
  });

  it("separates the printed address from the date, so crawlers don't join them", async () => {
    const html = await render("https://madgrades.com", "/about");
    const text = html.replace(/<[^>]*>/g, "");
    expect(text).toMatch(/https:\/\/madgrades\.com\/about\s+Retrieved /);
  });

  it("shows the rollout bar instead on madgrades.com, linking to the same page on classic.madgrades.com", async () => {
    const html = await render("https://madgrades.com", "/search?query=calc");
    expect(html).toMatch(/<aside[^>]*data-rollout-banner/);
    expect(html).not.toContain("data-beta-banner");
    expect(html).toMatch(
      /<a[^>]*href="https:\/\/classic\.madgrades\.com\/search\?query=calc"[^>]*data-rollout-classic/,
    );
    expect(html).not.toMatch(noindexPattern);
  });

  it("never shows the rollout bar on the beta", async () => {
    const html = await render("https://beta.madgrades.com", "/about");
    expect(html).not.toMatch(/<aside[^>]*data-rollout-banner/);
  });
});
