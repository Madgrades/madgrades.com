import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import type { PrerequisitesView } from "../../../domain/prerequisites/prerequisites-view.ts";
import {
  and,
  course,
  Coverage,
  or,
  view,
} from "../../prerequisites/prerequisites-view.fixtures.ts";
import CourseRequisites from "./course-requisites.astro";

async function render(shown: PrerequisitesView): Promise<string> {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(CourseRequisites, { props: { view: shown } });
}

describe("CourseRequisites", () => {
  it("shows the summary, the first rows both ways and a link to the page", async () => {
    const html = await render(
      view(
        Coverage.FULL,
        "(ECON 301 or ECON 311) and (ECON 302 or ECON 312) and ECON 330",
        and(
          or(course("ECON 301"), course("ECON 311")),
          or(course("ECON 302"), course("ECON 312")),
          course("ECON 330"),
        ),
        { later: ["ECON 435", "ECON 436", "FINANCE 420", "FINANCE 421"] },
      ),
    );
    expect(html).toMatch(/<h2[^>]*>Requisites<\/h2>/);
    expect(html).toContain(
      "Courses you need to take first, from UW&#39;s course catalog",
    );
    // Mixed "and" and "or" read as a list, never one long sentence.
    expect(html).toContain("Requisites: you need all of these.");
    expect(html).toContain("<li>one of ECON 301 or 311</li>");
    expect(html.match(/class="cr-text"/g)?.length ?? 0).toBe(6);
    expect(html).toContain(
      "4 courses in 2 subjects list PSYCH 403 as a requisite.",
    );
    expect(html).toContain(
      'href="/courses/nzbq/psychology-of-personality/prerequisites"',
    );
    expect(html).toContain("See all requisites");
    expect(html).not.toContain("leads to");
  });

  it("says what the Guide won't allow, in its words, with codes linked", async () => {
    // ECON 400, page 1022: "Not open to students with credit for ECON 410."
    const html = await render(
      view(Coverage.FULL, "ECON 310", course("ECON 310"), {
        exclusions: ["ECON 410"],
      }),
    );
    expect(html).toContain("data-course-exclusion");
    expect(html).toContain("Not open to students with credit for");
    expect(html).toMatch(/<a href="\/courses\/[a-z0-9]+\/[^"]*">ECON 410<\/a>/);
    // An excluded course is never shown as a requisite.
    expect(html).not.toMatch(/class="cr-code"[^>]*>ECON 410/);
  });
});
