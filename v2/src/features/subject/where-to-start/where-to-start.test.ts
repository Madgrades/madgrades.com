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

const source = {
  academicYear: "2026-27",
  pdfUrl: "https://guide.wisc.edu/pdf/courses.pdf",
  archiveUrl:
    "https://github.com/Madgrades/madgrades-pdf-archive/blob/3390783/catalog/2026-27-spring/courses.pdf",
  page: undefined,
};

async function render(whereToStart: WhereToStartView): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(WhereToStart, {
    props: {
      whereToStart,
      report: {
        entityName: "COMP SCI: Computer Sciences",
        entityCode: "266",
        pagePath: "/subjects/266/computer-sciences",
      },
    },
  });
}

describe("WhereToStart", () => {
  it("renders nothing at all for a subject with no course to suggest", async () => {
    // PSYCH 202 leads to only one course in the subject, too few to suggest.
    const html = await render({
      starting: [course("ngri", "PSYCH 202", 1)],
      nextSteps: [],
      source,
    });
    expect(html).not.toContain("Where to start");
    expect(html).not.toContain("data-where-to-start");
    expect(html).not.toContain("#where-to-start");
    expect(html).not.toContain("No course in this subject");
  });

  it("lists starting courses, then next steps, with what they lead to", async () => {
    const html = await render({
      starting: [course("abcd", "COMP SCI 220", 263)],
      nextSteps: [course("efgh", "COMP SCI 300", 255)],
      source,
    });
    expect(html).toContain("Where to start");
    expect(html).toContain("Comes before 263 courses in 2 subjects");
    expect(html.indexOf("COMP SCI 220")).toBeLessThan(
      html.indexOf("Courses to take next"),
    );
    expect(html).toContain('href="/courses/abcd/course-comp-sci-220"');
    // Ranked by what they lead to: no GPA anywhere.
    expect(html).not.toContain("GPA");
  });

  it("leaves out graduate courses and ones that lead to too few", async () => {
    const html = await render({
      starting: [course("abcd", "MATH 709", 5), course("efgh", "MATH 96", 2)],
      nextSteps: [],
      source,
    });
    expect(html).not.toContain("MATH 709");
    expect(html).not.toContain("MATH 96");
    expect(html).not.toContain("Where to start");
    expect(html).not.toContain("Courses to take next");
    expect(html).not.toContain("Report a data issue");
  });

  it("says how it ranks in its intro, with no fold to open", async () => {
    const html = await render({
      starting: [course("abcd", "COMP SCI 220", 263)],
      nextSteps: [],
      source,
    });
    expect(html).toContain(
      "ranked by how many other courses list them as a requisite or as one option",
    );
    expect(html).not.toContain("data-where-to-start-method");
  });

  it("cites the Guide edition and its archived copy, with Report a data issue", async () => {
    const html = await render({
      starting: [course("abcd", "COMP SCI 220", 263)],
      nextSteps: [],
      source,
    });
    expect(html).toContain("UW&#39;s 2026\u2060–\u206027 course catalog");
    expect(html).toContain("Archived copy (PDF)");
    expect(html).toContain("Report a data issue");
    expect(html).toContain("registrar.wisc.edu/dars");
  });

  it("shows 3 courses a list and folds the rest behind Show more", async () => {
    const html = await render({
      starting: ["A", "B", "C", "D", "E"].map((letter, index) =>
        course(`abc${letter.toLowerCase()}`, `MATH ${String(100 + index)}`, 10),
      ),
      nextSteps: [],
      source,
    });
    expect(html).toContain("Show 2 more");
    const more = html.slice(html.indexOf("data-where-to-start-more"));
    expect(more).toContain("MATH 103");
    expect(more).not.toContain("MATH 102");
  });

  it("opens a saved Guide release asset on this site", async () => {
    const sha =
      "1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c";
    const html = await render({
      starting: [course("abcd", "COMP SCI 220", 263)],
      nextSteps: [],
      source: {
        ...source,
        archiveUrl: `https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/${sha}.pdf`,
      },
    });
    expect(html).toContain(`href="/sources/guide/${sha}.pdf"`);
  });
});
