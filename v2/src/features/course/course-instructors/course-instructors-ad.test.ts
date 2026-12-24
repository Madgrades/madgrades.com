import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import CourseInstructors from "./course-instructors.astro";
import type { InstructorSummary } from "./instructor-summaries.ts";

vi.mock("astro:env/server", () => ({
  ADSENSE_CLIENT: "ca-pub-test",
  ADSENSE_SEARCH_SLOT: "1234",
}));

const instructor: InstructorSummary = {
  id: "001",
  name: "Marc Renault",
  years: { first: 2018, last: 2026 },
  termCount: 9,
  grades: gradesFromCounts({ A: 40, AB: 20, B: 20, BC: 0, C: 0, D: 0, F: 0 }),
};

async function render(instructors: readonly InstructorSummary[]) {
  const container = await AstroContainer.create();
  return container.renderToString(CourseInstructors, {
    props: { instructors, selectedId: undefined, courseUrl: "/courses/x/y" },
  });
}

describe("CourseInstructors' ad", () => {
  it("ends the list, the only place AdSense allows an in-feed ad", async () => {
    const html = await render([instructor]);
    expect(html.indexOf('data-ad-placement="instructors"')).toBeGreaterThan(
      html.indexOf("Marc Renault"),
    );
  });

  it("is left out when the course lists no instructors", async () => {
    expect(await render([])).not.toContain("data-ad-placement");
  });
});
