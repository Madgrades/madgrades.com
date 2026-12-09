import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { noGrades } from "../../../domain/grades/grades.ts";
import OfferedNextTerm from "./offered-next-term.astro";

describe("OfferedNextTerm", () => {
  it("renders links into search filtered by subject and termCode", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferedNextTerm, {
      props: {
        nextTerm: {
          code: 1272,
          season: "fall",
          year: 2026,
          label: "Fall 2026",
        },
        subjects: [
          {
            code: "266",
            abbreviation: "COMP SCI",
            name: "Computer Sciences",
            href: "/subjects/266",
            graded: 23600,
            grades: noGrades,
          },
        ],
      },
    });
    expect(html).toContain("Offered in Fall 2026");
    expect(html).toContain("/search?termCode=1272");
    expect(html).toContain("/search?subjects=266&amp;termCode=1272");
    expect(html).toContain("COMP SCI");
  });

  it("renders nothing when nextTerm is undefined", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferedNextTerm, {
      props: {
        nextTerm: undefined,
        subjects: [],
      },
    });
    expect(html.trim()).toBe("");
  });
});
