import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { noGrades } from "../../domain/grades/grades.ts";
import type { Term } from "../../domain/terms/term.ts";
import CourseCues from "./course-cues.astro";

const term = (code: number, season: Term["season"], year: number): Term => ({
  code,
  season,
  year,
  label: `${season === "fall" ? "Fall" : "Spring"} ${String(year)}`,
});

describe("CourseCues", () => {
  it("shows level, how often, last term and size", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCues, {
      props: {
        code: "COMP SCI 577",
        cues: {
          grades: noGrades,
          lastTerm: term(1272, "fall", 2026),
          recentTerms: [
            term(1252, "fall", 2024),
            term(1254, "spring", 2025),
            term(1262, "fall", 2025),
            term(1264, "spring", 2026),
          ],
          gradedPerYear: 812.3,
        },
      },
    });
    expect(html).toContain("500-level");
    expect(html).toContain("Fall &amp; Spring");
    expect(html).toContain("Last taught Fall 2026");
    expect(html).toContain("~810 students/yr");
  });

  it("leaves out what it doesn't know", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCues, {
      props: {
        code: undefined,
        cues: {
          grades: noGrades,
          lastTerm: undefined,
          recentTerms: [],
          gradedPerYear: 0,
        },
      },
    });
    expect(html).not.toContain("<li");
  });
});
