import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import type {
  StartingCourse,
  WhereToStart as WhereToStartView,
} from "../../../domain/prerequisites/starting-course.ts";
import WhereToStart from "./where-to-start.astro";

const course = (
  code: string,
  listing: string,
  laterCount: number,
): StartingCourse => ({
  code,
  title: `Course ${listing}`,
  codes: [listing],
  grades: { kind: "none" },
  laterCount,
  laterSubjectCount: 2,
});

async function render(whereToStart: WhereToStartView): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(WhereToStart, { props: { whereToStart } });
}

describe("WhereToStart", () => {
  it("lists starting courses, then next steps, with what they lead to", async () => {
    const html = await render({
      starting: [course("abcd", "COMP SCI 220", 263)],
      nextSteps: [course("efgh", "COMP SCI 300", 255)],
    });
    expect(html).toContain("Where to start");
    expect(html).toContain("Leads to 263 courses in 2 subjects");
    expect(html.indexOf("COMP SCI 220")).toBeLessThan(
      html.indexOf("Common next steps"),
    );
    expect(html).toContain('href="/courses/abcd/course-comp-sci-220"');
    // Ranked by what they lead to: no GPA anywhere.
    expect(html).not.toContain("GPA");
  });

  it("leaves out graduate courses and ones that lead to too few", async () => {
    const html = await render({
      starting: [course("abcd", "MATH 709", 5), course("efgh", "MATH 96", 2)],
      nextSteps: [],
    });
    expect(html).not.toContain("MATH 709");
    expect(html).not.toContain("MATH 96");
    expect(html).toContain(
      "No course in this subject both needs nothing first and leads to 3 or more other courses.",
    );
    expect(html).not.toContain("Common next steps");
  });
});
