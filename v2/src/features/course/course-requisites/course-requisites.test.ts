import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import type { GuideRequisites } from "../../../domain/prerequisites/guide-requisites.ts";
import CourseRequisites from "./course-requisites.astro";

const citation = {
  academicYear: "2026-27",
  archiveUrl:
    "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
  page: 1162,
};
const stated = (text: string): GuideRequisites => ({
  kind: "stated",
  text,
  citation,
});

async function render(
  requisites: GuideRequisites,
  extra: { laterCount?: number; href?: string; disclaimed?: boolean } = {},
): Promise<string> {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(CourseRequisites, {
    props: {
      requisites,
      code: "M E 441",
      laterCount: undefined,
      href: undefined,
      disclaimed: false,
      ...extra,
      report: {
        entityKind: "course",
        entityName: "M E 441: Radiation Heat Transfer",
        entityCode: "mwdd",
        pagePath: "/courses/mwdd",
      },
    },
  });
}

describe("CourseRequisites", () => {
  it("quotes the Guide, time limits and same-semester courses included", async () => {
    for (const text of [
      "M E 340. Not open to students with credit for E C E 739 prior to fall 2024.",
      "Concurrent enrollment in JOURN 202",
      "ANTHRO 102, 212, 321, 322, or graduate/professional standing",
    ]) {
      const html = await render(stated(text));
      expect(html).toContain(`lang="en">${text}</blockquote>`);
      // The heading already says Requisites.
      expect(html).not.toContain("Requisites:");
    }
  });

  it("cites the Guide's page, says it isn't official and can be reported", async () => {
    const html = await render(stated("Sophomore standing"));
    expect(html).toContain("course catalog, page 1162");
    expect(html).toContain("#page=1162");
    expect(html).toContain("Not official.");
    expect(html).toContain("Report a data issue");
  });

  it("doesn't say it isn't official twice on one page", async () => {
    const html = await render(stated("M E 340"), { disclaimed: true });
    expect(html).not.toContain("Not official.");
  });

  it("links a requisites page only when there is one", async () => {
    expect(await render(stated("Junior standing"))).not.toContain(
      "data-course-requisites-all",
    );
    expect(
      await render(stated("M E 340"), { href: "/courses/mwdd/prerequisites" }),
    ).toContain('href="/courses/mwdd/prerequisites"');
  });

  it("counts the courses that list it, and says nothing about none or unknown", async () => {
    const one = await render(stated("M E 340"), { laterCount: 1 });
    expect(one).toContain(
      "We found 1 course that lists M E 441 as a requisite. Some requisites couldn&#39;t be read and may name it too.",
    );
    for (const extra of [{ laterCount: 0 }, {}]) {
      expect(await render(stated("M E 340"), extra)).not.toContain(
        "as a requisite",
      );
    }
  });

  it("tells none from unknown", async () => {
    expect(await render({ kind: "none", citation })).toContain(
      "The catalog lists no requisites for this course.",
    );
    const unknown = await render({ kind: "not-in-guide" });
    expect(unknown).toContain("so we can&#39;t show its requisites.");
    expect(unknown).not.toContain("no requisites");
  });
});
