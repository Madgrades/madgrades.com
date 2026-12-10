import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import {
  noNonLetterGrades,
  nonLetterFromCounts,
} from "../../domain/grades/non-letter-grades.ts";
import NonLetterGrades from "./non-letter-grades.astro";

const sample = nonLetterFromCounts({
  S: 77,
  U: 10,
  CR: 0,
  N: 0,
  P: 14,
  I: 44,
  NW: 7,
  NR: 0,
  Other: 2,
});

describe("NonLetterGrades", () => {
  it("renders nothing when there are no non-letter grades", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NonLetterGrades, {
      props: { nonLetter: noNonLetterGrades },
    });
    expect(html.trim()).toBe("");
  });

  it("renders a collapsed disclosure with only non-zero codes and meanings", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NonLetterGrades, {
      props: { nonLetter: sample, afTotal: 1000, mode: "disclosure" },
    });
    expect(html).toContain("<details");
    expect(html).toContain("154 non-letter grades");
    expect(html).toContain("Satisfactory");
    expect(html).toContain("Unsatisfactory");
    expect(html).toContain("Progress");
    expect(html).toContain("Incomplete");
    expect(html).toContain("No Work");
    expect(html).toContain("Other");
    expect(html).not.toContain("No Credit");
    expect(html).not.toContain("No Report");
  });

  it("renders expanded horizontal bars for non-letter-only distributions", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NonLetterGrades, {
      props: { nonLetter: sample, afTotal: 0, mode: "expanded" },
    });
    expect(html).toContain("non-letter-expanded");
    expect(html).toContain("154 non-letter grades (no A to F grades)");
    expect(html).toContain("50.0%");
    expect(html).not.toContain("<details");
  });
});
