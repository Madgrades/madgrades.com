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
  it("shows the summary, the count and a link, with no rows out of their groups", async () => {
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
    // One line under the heading: the requisites themselves.
    expect(html).not.toContain("Courses you need to take first");
    expect(html).toContain("You need all of these:");
    expect(html).toContain("<li>one of ECON 301 or 311</li>");
    // Rows picked out of their groups would read as the requisites.
    expect(html).not.toContain("ECON 435");
    expect(html).toContain(
      "4 courses in 2 subjects list PSYCH 403 as a requisite.",
    );
    expect(html).toContain(
      'href="/courses/nzbq/psychology-of-personality/prerequisites"',
    );
    expect(html).toContain("See all requisites");
    expect(html).not.toContain("leads to");
  });

  it("says what the Guide won't allow in one sentence, with codes linked", async () => {
    // ECON 400, page 1022: "Not open to students with credit for ECON 410."
    const html = await render(
      view(Coverage.FULL, "ECON 310", course("ECON 310"), {
        exclusions: ["ECON 410"],
      }),
    );
    expect(html).toMatch(
      /<strong>Not open to students with credit for <a href="\/courses\/[a-z0-9]+\/[^"]*">ECON 410<\/a>\.<\/strong>/,
    );
    // The summary names only the requisite, never the excluded course.
    expect(html).toContain("Requisites: ECON 310.");
    expect(html).not.toMatch(/Requisites:[^<]*ECON 410/);
  });

  it("says when it couldn't read the requisites, and names none as needed", async () => {
    const html = await render(
      view(Coverage.PARTIAL, "PSYCH 202 or consent of instructor", {
        type: "unparsed",
        text: "PSYCH 202 or consent of instructor",
      }),
    );
    expect(html).toContain(
      "We couldn&#39;t fully read this course&#39;s requisites.",
    );
    expect(html).not.toContain("Requisites: PSYCH 202");
  });

  it("says no course lists it, with no year when the Guide's is unknown", async () => {
    const html = await render(view(Coverage.NONE, "", undefined));
    expect(html).toContain("Requisites: none.");
    expect(html).toContain("lists PSYCH 403 as a requisite.");
    expect(html).not.toContain("the  Guide");
  });
});
