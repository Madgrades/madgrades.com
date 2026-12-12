import { create } from "@bufbuild/protobuf";
import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import { prerequisitesViewFromWire } from "../../../api/wire/prerequisites-wire.ts";
import { ShowCoursePrerequisitesPageResponseSchema } from "../../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import { CourseRequisites_ParseCoverage as Coverage } from "../../../gen/madgrades/v2/requisites_pb.ts";
import type { PrerequisitesView } from "../../../domain/prerequisites/prerequisites-view.ts";
import { loadPrerequisites } from "../load-prerequisites.ts";
import PrerequisitesPage from "./prerequisites-page.astro";

const banned = [
  "Read in full",
  "Partly read",
  "Reads as met",
  "Course parts checked",
  "Opens up",
  "eligible",
  "you can enroll",
];

function view(
  coverage: Coverage,
  text: string,
  tree: Record<string, unknown> | undefined,
): PrerequisitesView {
  const found = prerequisitesViewFromWire(
    create(ShowCoursePrerequisitesPageResponseSchema, {
      course: {
        name: "courses/x",
        title: "Psychology of Personality",
        code: "nzbq",
        number: "403",
      },
      codes: ["PSYCH 403"],
      requisites: {
        text,
        parseCoverage: coverage,
        ...(tree === undefined ? {} : { tree: tree as never }),
        courses: [{ listing: "PSYCH 202" }],
        source: {
          academicYear: "2026-27",
          url: "https://guide.wisc.edu/pdf/courses.pdf",
          archiveUrl: "https://example.org/courses.pdf",
          page: 1958,
        },
      },
      courses: [
        {
          listing: "PSYCH 202",
          course: { name: "courses/y", code: "ngri", title: "Intro to Psych" },
          hasPage: true,
        },
      ],
    }),
  );
  if (found === undefined) {
    throw new Error("no view");
  }
  return found;
}

async function render(shown: PrerequisitesView): Promise<string> {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(PrerequisitesPage, {
    props: { view: shown },
  });
}

describe("PrerequisitesPage", () => {
  it("lets a read requirement be ticked, under the warning", async () => {
    const html = await render(
      view(Coverage.FULL, "PSYCH 202", {
        type: "course",
        code: "PSYCH 202",
        printed: "PSYCH 202",
      }),
    );
    expect(html).toContain("Not official. Check UW-Madison&#39;s <a");
    expect(html).toContain('href="https://advising.wisc.edu/find-an-advisor/"');
    expect(html).toContain(
      'href="https://guide.wisc.edu/pdf/courses.pdf#page=1958"',
    );
    expect(html).toContain(
      'courses.pdf#page=1958" target="_blank" rel="noopener noreferrer">course catalog (the Guide)</a>',
    );
    expect(html).toContain('aria-label="PSYCH 202"');
    expect(html).toContain("Show the catalog&#39;s exact wording");
    for (const label of banned) {
      expect(html).not.toContain(label);
    }
  });

  it("shows a partly read requirement as the Guide's words, with no ticks", async () => {
    const html = await render(
      view(Coverage.PARTIAL, "PSYCH 202 or consent of instructor", {
        type: "unparsed",
        text: "PSYCH 202 or consent of instructor",
      }),
    );
    expect(html).toContain("PSYCH 202 or consent of instructor");
    expect(html).not.toContain('type="checkbox"');
    expect(html).toContain("Not official");
  });

  it("says when the Guide lists nothing", async () => {
    const html = await render(view(Coverage.NONE, "", undefined));
    expect(html).toContain("The catalog lists nothing this course needs first.");
  });
});

describe("loadPrerequisites", () => {
  const shown = view(Coverage.NONE, "", undefined);
  const api = {
    coursePrerequisites: (code: string) =>
      Promise.resolve(code === "nzbq" ? shown : undefined),
  };

  it.each([
    ["a code with the title", "nzbq", "psychology-of-personality", "ready"],
    ["an unknown code", "zzzz", "", "not-found"],
    ["something that isn't a code", "psych-403", "", "not-found"],
  ])("finds %s", async (_, segment, label, kind) => {
    expect((await loadPrerequisites(api, segment, label, "")).kind).toBe(kind);
  });

  it("moves the short URL to the one with the title", async () => {
    expect(await loadPrerequisites(api, "NZBQ", "", "?a=1")).toEqual({
      kind: "moved",
      location: "/courses/nzbq/psychology-of-personality/prerequisites?a=1",
    });
  });
});
