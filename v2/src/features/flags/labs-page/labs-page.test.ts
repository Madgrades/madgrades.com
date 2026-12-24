import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale, type RenderLocale } from "../../../i18n/i18n.ts";
import {
  noFlags,
  type FlagState,
  type KillSwitch,
} from "../../../site/flags/flag-evaluation.ts";
import type { FlagDefinition } from "../../../site/flags/flag-registry.ts";
import LabsPage from "./labs-page.astro";

const trends: FlagDefinition = {
  name: "trends",
  description: "GPA trend lines",
  owner: "test",
  stage: {
    kind: "labs",
    title: { id: "test.trends", message: "GPA over time" },
    summary: { id: "test.trendsLine", message: "See if a course got harder." },
    picture: {
      src: "/labs/trends.webp",
      width: 640,
      height: 400,
      alt: { id: "test.trendsAlt", message: "A line chart of GPA by term" },
    },
  },
  added: "2026-12-11",
  removal: "test",
};
const unfinished: FlagDefinition = {
  ...trends,
  name: "unfinished",
  stage: { kind: "internal" },
};

async function render(
  registry: readonly FlagDefinition[],
  flags: FlagState = noFlags,
  killSwitch: KillSwitch = { kind: "none" },
  locale: RenderLocale = "en",
): Promise<string> {
  const container = await AstroContainer.create();
  return withLocale(locale, () =>
    container.renderToString(LabsPage, {
      props: { registry, flags, killSwitch },
    }),
  );
}

describe("LabsPage", () => {
  it("lists each experiment with its picture and a button to turn it on", async () => {
    const html = await render([trends, unfinished]);
    expect(html).toContain("GPA over time");
    expect(html).toContain("See if a course got harder.");
    expect(html).not.toContain("Experimental");
    expect(html).toMatch(
      /<img[^>]*src="\/labs\/trends\.webp"[^>]*width="640"[^>]*height="400"[^>]*alt="A line chart of GPA by term"/,
    );
    expect(html).toMatch(/<form[^>]*method="post"[^>]*action="\/labs"/);
    expect(html).toMatch(/name="flag" value="trends"/);
    expect(html).toMatch(/name="on" value="1"/);
    expect(html).toContain("Turn on");
    expect(html).not.toContain("unfinished");
  });

  it("offers to turn off an experiment that is on", async () => {
    const html = await render([trends], {
      on: new Set(["trends"]),
      optedIn: ["trends"],
      owner: undefined,
    });
    expect(html).toMatch(/data-flag="trends"[^>]*data-flag-on/);
    expect(html).toMatch(/name="on" value="0"/);
    expect(html).toContain("Turn off");
  });

  it("shows a paused experiment without a button", async () => {
    const html = await render([trends], noFlags, { kind: "all" });
    expect(html).toContain("Paused for everyone");
    expect(html).not.toContain("<form");
  });

  it("says when there is nothing to try, in each language", async () => {
    expect(await render([unfinished])).toContain(
      "Nothing to try right now. Check back soon.",
    );
    expect(await render([], noFlags, { kind: "none" }, "es")).toContain(
      "No hay nada que probar por ahora.",
    );
    expect(await render([], noFlags, { kind: "none" }, "zh-CN")).toContain(
      "目前没有可试用的功能",
    );
  });
});
