import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiTiming } from "../../api/server/api-timing.ts";
import { withLocale, type RenderLocale } from "../../i18n/i18n.ts";
import NotFoundPage from "../../pages/404.astro";
import { noFlags } from "./flag-evaluation.ts";
import type { FlagStage } from "./flag-registry.ts";
// Astro doesn't export the class the Container API renders through; a spy on
// it is the only way to give a page a client address.
import { FetchState } from "../../../node_modules/astro/dist/core/fetch/fetch-state.js";

// The 404 page is tested here: a test under src/pages would ship as a route.

const registry = vi.hoisted(() => {
  const title = { id: "test.lab", message: "Course maps" };
  const stages = {
    "open-lab": { kind: "labs", title, summary: title },
    "killed-lab": { kind: "labs", title, summary: title },
    "launched-lab": { kind: "launched", launched: "2026-12-24" },
    "internal-flag": { kind: "internal" },
  } satisfies Record<string, FlagStage>;
  return Object.entries(stages).map(([name, stage]) => ({ name, stage }));
});
vi.mock("./flag-registry.ts", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  flagRegistry: registry,
  flagNamed: (name: string) => registry.find((flag) => flag.name === name),
}));
vi.mock("astro:env/server", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  MADGRADES_FLAGS_OFF: "killed-lab",
}));
vi.mock("../load-chrome.ts", () => ({
  loadChrome: () =>
    Promise.resolve({
      search: { subjects: {}, labels: {} },
      updatedTerm: "Fall 2025",
      uptime: { kind: "up", percent: 99.9 },
      now: new Date("2026-12-24T12:00:00Z"),
    }),
}));

beforeEach(() => {
  vi.spyOn(FetchState.prototype, "getClientAddress").mockReturnValue(
    "127.0.0.1",
  );
});

async function notFound(
  query: string,
  locale: RenderLocale = "en",
  path = "/404",
): Promise<Response> {
  const container = await AstroContainer.create({
    renderers: await loadRenderers([getContainerRenderer()]),
  });
  return withLocale(locale, () =>
    container.renderToResponse(NotFoundPage, {
      partial: false,
      request: new Request(`http://localhost:4321${path}${query}`),
      locals: { look: "parity", apiTiming: new ApiTiming(), flags: noFlags },
    }),
  );
}

describe("a page behind a lab the visitor doesn't have on", () => {
  it("is a 404 that names the lab and links to its row", async () => {
    const response = await notFound("?lab=open-lab");
    expect(response.status).toBe(404);
    const html = await response.text();
    expect(html).toContain("This page is in Labs");
    expect(html).toContain("Turn on Course maps to see it.");
    expect(html).toMatch(/<a[^>]*href="\/labs#flag-open-lab"/);
    expect(html).toMatch(/<meta name="robots" content="noindex"/);
  });

  it("is the plain 404 for a missing address with the parameter", async () => {
    const response = await notFound("?lab=open-lab", "en", "/nope");
    const html = await response.text();
    expect(html).toContain("Page not found");
    expect(html).not.toContain("in Labs");
  });

  it("says so in the visitor's language", async () => {
    const chinese = await notFound("?lab=open-lab", "zh-CN");
    expect(await chinese.text()).toContain("开启“Course maps”即可查看。");
    const spanish = await notFound("?lab=open-lab", "es");
    expect(await spanish.text()).toContain(
      "Activa &quot;Course maps&quot; para verla.",
    );
  });

  it.each(["", "killed-lab", "launched-lab", "internal-flag", "<b>x"])(
    "is the plain 404 for %j, which nobody can turn on",
    async (name) => {
      const response = await notFound(`?lab=${encodeURIComponent(name)}`);
      expect(response.status).toBe(404);
      const html = await response.text();
      expect(html).toContain("Page not found");
      expect(html).not.toContain("in Labs");
    },
  );
});
