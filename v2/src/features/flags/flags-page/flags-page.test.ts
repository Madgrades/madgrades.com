import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import type { FlagState } from "../../../site/flags/flag-evaluation.ts";
import type { FlagDefinition } from "../../../site/flags/flag-registry.ts";
import FlagsPage from "./flags-page.astro";

const unfinished: FlagDefinition = {
  name: "unfinished",
  description: "Shows the prerequisites page",
  owner: "test",
  stage: { kind: "internal" },
  added: "2026-12-11",
  removal: "test",
};
const trends: FlagDefinition = {
  ...unfinished,
  name: "trends",
  stage: {
    kind: "labs",
    title: { id: "test.trends", message: "GPA over time" },
    summary: { id: "test.trendsLine", message: "See if a course got harder." },
  },
};
const owner: FlagState = {
  on: new Set(["unfinished"]),
  optedIn: ["unfinished"],
  owner: { names: ["unfinished"], expires: 0 },
};

async function render(registry: readonly FlagDefinition[]): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(FlagsPage, {
    props: { registry, flags: owner, killSwitch: { kind: "none" } },
  });
}

describe("FlagsPage", () => {
  it("lists only unfinished features, each posting to /flags", async () => {
    const html = await render([unfinished, trends]);
    expect(html).toMatch(/data-flag="unfinished"[^>]*data-flag-on/);
    expect(html).toContain("Shows the prerequisites page");
    expect(html).toContain("Only you");
    expect(html).toMatch(/<form[^>]*method="post"[^>]*action="\/flags"/);
    expect(html).not.toContain('data-flag="trends"');
  });

  it("links to Labs and can forget the browser", async () => {
    const html = await render([]);
    expect(html).toContain("No unfinished features right now.");
    expect(html).toContain('href="/labs"');
    expect(html).toMatch(/name="forget" value="1"/);
  });
});
