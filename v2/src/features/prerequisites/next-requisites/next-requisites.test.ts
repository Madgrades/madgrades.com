import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import type { NextRequisites } from "../../../domain/prerequisites/next-requisites.ts";
import NextRequisitesList from "./next-requisites.astro";

const render = async (props: NextRequisites) => {
  const container = await AstroContainer.create();
  return container.renderToString(NextRequisitesList, { props: { ...props } });
};
const row = (n: number, text: string | undefined) => ({
  listing: `MATH ${String(n)}`,
  course: { code: `aaa${String.fromCharCode(97 + n)}`, title: "Calculus" },
  hasPage: true,
  text,
});

describe("NextRequisites", () => {
  it("links each requisite's page and quotes its words in English", async () => {
    const html = await render({
      rows: [row(1, "MATH 112 & 113"), row(2, undefined)],
      missing: ["ECON 999", "ECON 998"],
    });
    expect(html).toContain('href="/courses/aaab/calculus/prerequisites"');
    expect(html).toMatch(/<span lang="en"[^>]*>MATH 112 &amp; 113<\/span>/);
    expect(html.match(/lang="en"/g)).toHaveLength(1);
    expect(html).toContain(
      "We don&#39;t have requisites for ECON 999 and ECON 998.",
    );
    expect(html).not.toContain("Show all");
  });

  it("shows five of a long list, then all", async () => {
    const rows = Array.from({ length: 8 }, (_, n) => row(n, "None"));
    const html = await render({ rows, missing: [] });
    expect(html.match(/data-next-requisite=/g)).toHaveLength(8);
    expect(html.match(/is-rest/g)).toHaveLength(3);
    expect(html).toContain("Show all 8");
  });

  it("is nothing without requisites", async () => {
    expect((await render({ rows: [], missing: [] })).trim()).toBe("");
  });
});
