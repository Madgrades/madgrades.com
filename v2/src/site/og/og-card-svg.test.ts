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
      range: "Fall 2020 to Spring 2026",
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
    // Every bar alike: no grade singled out by colour, weight or underline.
    const barFills = [...svg.matchAll(/rx="6" fill="([^"]+)"/g)].map(
      (match) => match[1],
    );
    expect(barFills).toHaveLength(7);
    expect(new Set(barFills)).toEqual(new Set(["#c95f5e"]));
    expect(svg).not.toContain('font-weight="800"');
    expect(svg).toContain("42%");
  });

  it("escapes XML special characters in titles and eyebrows", () => {
    const svg = renderGradeOgSvg({
      range: "Fall 2020 to Spring 2026",
      eyebrow: "ART & DESIGN 101",
      title: "Color <Theory> & Practice",
      grades: noGrades,
    });
    expect(svg).toContain("ART &amp; DESIGN 101");
    expect(svg).toContain("Color &lt;Theory&gt; &amp; Practice");
    expect(svg).toContain("No grades reported");
  });
});

describe("OG card GPA", () => {
  it("rounds the GPA as the page does, half up", () => {
    // 40.5 / 20 = 2.025, which toFixed(2) wrote as "2.02".
    const svg = renderGradeOgSvg({
      range: undefined,
      eyebrow: "MATH 101",
      title: "Algebra",
      grades: gradesFromCounts({ A: 0, AB: 1, B: 0, BC: 0, C: 18, D: 1, F: 0 }),
    });
    expect(svg).toContain(">2.03<");
  });
});

describe("OG card credit", () => {
  const grades = gradesFromCounts({
    A: 3,
    AB: 1,
    B: 1,
    BC: 0,
    C: 0,
    D: 0,
    F: 1,
  });

  it("names the GPA's range and the Registrar as its source", () => {
    const svg = renderGradeOgSvg({
      eyebrow: "BOTANY 130",
      title: "General Botany",
      grades,
      range: "Fall 1996 to Spring 2026",
    });
    expect(svg).toContain("AVERAGE GPA");
    expect(svg).toContain(
      "Fall 1996 to Spring 2026 · Source: UW-Madison Registrar grade reports",
    );
  });

  it("says a shortlist's GPA pools its courses", () => {
    const svg = renderShortlistOgSvg({
      eyebrow: "SHORTLIST · 2 SAVED COURSES",
      title: "BOTANY 130, COMP SCI 400",
      subtitle: "",
      grades,
    });
    expect(svg).toContain("COMBINED GPA");
    expect(svg).toContain(
      "All terms of these courses · Source: UW-Madison Registrar grade reports",
    );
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
  });
});
