import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it, vi } from "vitest";
import { ApiTiming } from "../../api/server/api-timing.ts";
import { termName } from "../../i18n/term-name.ts";
import PageLayout from "./page-layout.astro";
import { noFlags } from "../../site/flags/flag-evaluation.ts";

const env = vi.hoisted((): { snowfallDefaultOn: boolean } => ({
  snowfallDefaultOn: false,
}));

vi.mock("astro:env/server", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  get SNOWFALL_DEFAULT_ON() {
    return env.snowfallDefaultOn;
  },
}));

async function render(
  now: string,
  snowfallDefaultOn: boolean,
  path = "/",
): Promise<string> {
  env.snowfallDefaultOn = snowfallDefaultOn;
  const container = await AstroContainer.create();
  return container.renderToString(PageLayout, {
    partial: false,
    request: new Request(new URL(path, "http://localhost:8080")),
    locals: { look: "parity", apiTiming: new ApiTiming(), flags: noFlags },
    props: {
      title: "Home",
      description: "",
      active: undefined,
      headerSearch: false,
      chrome: {
        search: { subjects: {}, labels: {} as never },
        updatedTerm: termName({ season: "fall", year: 2025 }),
        uptime: { kind: "up", percent: 99.9 },
        now: new Date(now),
      },
    },
  });
}

const winterDay = "2026-12-10T12:00:00Z";

describe("PageLayout's seasonal default", () => {
  it("starts winter snow off when SNOWFALL_DEFAULT_ON is false", async () => {
    const html = await render(winterDay, false);
    expect(html).toContain('data-seasonal-default="off"');
    expect(html).toMatch(/data-seasonal-toggle[^>]*aria-pressed="false"/);
  });

  it("starts winter snow on when SNOWFALL_DEFAULT_ON is true", async () => {
    const html = await render(winterDay, true);
    expect(html).toContain('data-seasonal-default="on"');
    expect(html).toMatch(/data-seasonal-toggle[^>]*aria-pressed="true"/);
  });

  it("starts snow on for a ?season=winter preview", async () => {
    const html = await render("2026-07-15T12:00:00Z", false, "/?season=winter");
    expect(html).toContain('data-season="winter"');
    expect(html).toContain('data-seasonal-default="on"');
  });

  it("keeps spring petals on by default", async () => {
    const html = await render("2026-04-20T12:00:00Z", false);
    expect(html).toContain('data-seasonal-default="on"');
  });
});
