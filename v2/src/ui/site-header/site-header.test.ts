import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { ApiTiming } from "../../api/server/api-timing.ts";
import { noFlags, type FlagState } from "../../site/flags/flag-evaluation.ts";
import SiteHeader from "./site-header.astro";

async function render(flags: FlagState): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(SiteHeader, {
    props: { active: "majors", search: undefined },
    locals: { look: "parity", apiTiming: new ApiTiming(), flags },
  });
}

describe("SiteHeader's menu", () => {
  it("links Majors on phones once it is on for everyone", async () => {
    const html = await render({ ...noFlags, on: new Set(["majors"]) });
    expect(html).toMatch(/<a[^>]*href="\/majors"[^>]*>\s*Majors/);
  });

  it("looks the same whether or not a visitor turned Majors on", async () => {
    expect(await render(noFlags)).not.toContain('href="/majors"');
    const optedIn = { on: new Set(["majors"]), optedIn: ["majors"] };
    expect(await render({ ...noFlags, ...optedIn })).not.toContain(
      'href="/majors"',
    );
  });
});
