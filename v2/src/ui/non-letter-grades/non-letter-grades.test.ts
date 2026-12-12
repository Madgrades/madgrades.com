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
  it("renders nothing when there are no grades outside A to F", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NonLetterGrades, {
      props: { nonLetter: noNonLetterGrades },
    });
    expect(html).not.toContain("<details");
    expect(html).not.toContain("non-letter-expanded");
  });

  it("renders a collapsed disclosure with only non-zero codes, meanings, and Registrar definitions", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NonLetterGrades, {
      props: { nonLetter: sample, afTotal: 1000, mode: "disclosure" },
    });
    expect(html).toContain("<details");
    expect(html).toContain("154 grades outside A to F");
    expect(html).toContain("Satisfactory");
    expect(html).toContain("Unsatisfactory");
    expect(html).toContain("Progress");
    expect(html).toContain("Incomplete");
    expect(html).toContain("No Work");
    expect(html).toContain("Other");
    expect(html).toContain('role="tooltip"');
    expect(html).toContain(
      "No Work: enrolled in the course but submitted little or no work.",
    );
    expect(html).toContain(
      "Progress: temporary mark for a multi-term thesis or research course still underway.",
    );
    expect(html).not.toContain("No Credit");
    expect(html).not.toContain("No Report");
  });

  it("labels the active series and comparison series during paired comparisons", async () => {
    const container = await AstroContainer.create();
    const selected = nonLetterFromCounts({
      S: 10,
      U: 0,
      CR: 2,
      N: 0,
      P: 0,
      I: 0,
      NW: 0,
      NR: 0,
      Other: 0,
    });
    const html = await container.renderToString(NonLetterGrades, {
      props: {
        nonLetter: selected,
        afTotal: 200,
        mode: "disclosure",
        scopeLabel: "Fall 2025",
        scopeTone: "compare",
        comparison: {
          label: "Cumulative",
          tone: "primary",
          nonLetter: sample,
          afTotal: 1000,
        },
      },
    });
    expect(html).toContain("12 grades outside A to F (Fall 2025)");
    expect(html).toMatch(/class="scope-name[^"]*">Fall 2025<\/span>/);
    expect(html).toMatch(/class="scope-name[^"]*">Cumulative<\/span>/);
    expect(html).toContain(
      "Credit: credit earned on a credit/no-credit basis, does not affect GPA.",
    );
  });

  it("renders expanded horizontal bars for non-letter-only distributions", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NonLetterGrades, {
      props: { nonLetter: sample, afTotal: 0, mode: "expanded" },
    });
    expect(html).toContain("non-letter-expanded");
    expect(html).toContain("154 grades, all outside A to F");
    expect(html).toContain("50.0%");
    expect(html).toContain('role="tooltip"');
    expect(html).not.toContain("<details");
  });

  it("draws each bar as long as its share of all grades", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NonLetterGrades, {
      props: {
        nonLetter: nonLetterFromCounts({
          S: 50,
          U: 0,
          CR: 0,
          N: 0,
          P: 1,
          I: 0,
          NW: 0,
          NR: 0,
          Other: 0,
        }),
        afTotal: 49,
        mode: "expanded",
      },
    });
    // S is half of all 100 grades, so half the track, not the full track
    // as the most common grade; P is 1%, with no 2% floor.
    expect(html).toMatch(/class="bar-fill[^"]*" style="width:50%"/);
    expect(html).toMatch(/class="bar-fill[^"]*" style="width:1%"/);
  });

  it("labels the active series in expanded mode when scoped", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NonLetterGrades, {
      props: {
        nonLetter: sample,
        afTotal: 0,
        mode: "expanded",
        scopeLabel: "Fall 2025",
      },
    });
    expect(html).toContain(
      "154 grades for Fall 2025, all outside A to F",
    );
  });

  it("draws every expanded bar alike, singling out no grade", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NonLetterGrades, {
      props: { nonLetter: sample, afTotal: 0, mode: "expanded" },
    });
    expect(html).toMatch(/class="bar-fill\b/);
    expect(html).not.toMatch(/class="[^"]*\btop\b/);
  });
});
