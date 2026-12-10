import { describe, expect, it } from "vitest";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import {
  ogCardHeight,
  ogCardWidth,
  renderGradeOgSvg,
  renderShortlistOgSvg,
  wrapLines,
} from "./og-card-svg.ts";

describe("wrapLines", () => {
  it("keeps short titles on one line", () => {
    expect(wrapLines("Introduction to Algorithms", 34, 2)).toEqual([
      "Introduction to Algorithms",
    ]);
  });

  it("wraps long titles cleanly and adds ellipsis when exceeding max lines", () => {
    const lines = wrapLines(
      "Special Topics in Theoretical Computer Science and Distributed Computing Systems",
      34,
      2,
    );
    expect(lines).toHaveLength(2);
    expect(lines[1]?.endsWith("…")).toBe(true);
  });
});

describe("renderGradeOgSvg", () => {
  it("renders a 1200x630 warm-paper card with unified tonal crimson histogram bars", () => {
    const svg = renderGradeOgSvg({
      eyebrow: "COMP SCI 577",
      title: "Introduction to Algorithms",
      grades: gradesFromCounts({
        A: 100,
        AB: 250,
        B: 150,
        BC: 60,
        C: 30,
        D: 5,
        F: 5,
      }),
    });
    expect(svg).toContain(
      `width="${ogCardWidth}" height="${ogCardHeight}" viewBox="0 0 1200 630"`,
    );
    expect(svg).toContain("#f7f5f0");
    expect(svg).toContain("Madgrades");
    expect(svg).toContain("COMP SCI 577");
    expect(svg).toContain("Introduction to Algorithms");
    expect(svg).toContain("600 grades");
    // Peak bar (AB) uses Badger red #c5050c with top edge #6e0408; other bars use muted crimson #c95f5e.
    expect(svg).toContain('fill="#c5050c"');
    expect(svg).toContain('fill="#c95f5e"');
    expect(svg).toContain('fill="#6e0408"');
    expect(svg).toContain("42%");
  });

  it("escapes XML special characters in titles and eyebrows", () => {
    const svg = renderGradeOgSvg({
      eyebrow: "ART & DESIGN 101",
      title: "Color <Theory> & Practice",
      grades: noGrades,
    });
    expect(svg).toContain("ART &amp; DESIGN 101");
    expect(svg).toContain("Color &lt;Theory&gt; &amp; Practice");
    expect(svg).toContain("No grades reported");
  });
});

describe("renderShortlistOgSvg", () => {
  it("renders the generic shortlist card when no grades are supplied", () => {
    const svg = renderShortlistOgSvg({
      eyebrow: "COURSE SHORTLIST",
      title: "Compare UW-Madison Courses",
      subtitle: "Save courses to compare grade distributions side by side.",
      grades: noGrades,
    });
    expect(svg).toContain("COURSE SHORTLIST");
    expect(svg).toContain("Compare UW-Madison Courses");
    expect(svg).toContain("SIDE-BY-SIDE");
    expect(svg).toContain('fill="#c5050c"');
    expect(svg).toContain('fill="#c95f5e"');
    expect(svg).toContain('fill="#6e0408"');
  });
});
