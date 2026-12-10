import { describe, expect, it } from "vitest";
import { formatCitations } from "./citation.ts";

const fixedDate = new Date("2026-12-10T15:30:00.000Z");

describe("formatCitations", () => {
  it("formats APA and BibTeX citations for a course page with listing", () => {
    const result = formatCitations({
      target: {
        kind: "course",
        title: "Introduction to Algorithms",
        listing: "COMP SCI 577",
      },
      url: "https://madgrades.com/courses/gxsj/introduction-to-algorithms?range=5y",
      accessedAt: fixedDate,
    });

    expect(result.key).toBe("madgrades_comp_sci_577_2026");
    expect(result.apa).toBe(
      "Madgrades. (n.d.). COMP SCI 577: Introduction to Algorithms grade distributions [Data set]. Madgrades, based on University of Wisconsin-Madison Office of the Registrar grade distribution reports. Retrieved December 10, 2026, from https://madgrades.com/courses/gxsj/introduction-to-algorithms?range=5y",
    );
    expect(result.bibtex).toBe(
      [
        "@misc{madgrades_comp_sci_577_2026,",
        "  author = {{Madgrades} and {University of Wisconsin-Madison Office of the Registrar}},",
        "  title = {{COMP SCI 577: Introduction to Algorithms Grade Distributions}},",
        "  year = {2026},",
        "  howpublished = {\\url{https://madgrades.com/courses/gxsj/introduction-to-algorithms?range=5y}},",
        "  note = {Accessed: 2026-12-10. Data sourced from University of Wisconsin-Madison Office of the Registrar grade distribution reports.}",
        "}",
      ].join("\n"),
    );
  });

  it("formats APA and BibTeX citations for a subject page", () => {
    const result = formatCitations({
      target: {
        kind: "subject",
        name: "Computer Sciences",
        abbreviation: "COMP SCI",
      },
      url: "https://madgrades.com/subjects/266/computer-sciences",
      accessedAt: fixedDate,
    });

    expect(result.key).toBe("madgrades_comp_sci_2026");
    expect(result.apa).toContain(
      "Computer Sciences (COMP SCI) grade distributions [Data set].",
    );
    expect(result.apa).toContain(
      "University of Wisconsin-Madison Office of the Registrar",
    );
    expect(result.bibtex).toContain(
      "title = {{Computer Sciences (COMP SCI) Grade Distributions}},",
    );
  });

  it("formats APA and BibTeX citations for an instructor page", () => {
    const result = formatCitations({
      target: {
        kind: "instructor",
        name: "Marc Renault",
      },
      url: "https://madgrades.com/instructors/kvme/marc-renault",
      accessedAt: fixedDate,
    });

    expect(result.key).toBe("madgrades_marc_renault_2026");
    expect(result.apa).toContain("Marc Renault grade distributions [Data set].");
    expect(result.bibtex).toContain(
      "title = {{Marc Renault Grade Distributions}},",
    );
  });

  it("formats APA and BibTeX citations for a semester page", () => {
    const result = formatCitations({
      target: {
        kind: "semester",
        term: "Spring 2026",
      },
      url: "https://madgrades.com/terms/spring-2026",
      accessedAt: fixedDate,
    });

    expect(result.key).toBe("madgrades_spring_2026_2026");
    expect(result.apa).toContain("Spring 2026 grade distributions [Data set].");
    expect(result.bibtex).toContain(
      "title = {{Spring 2026 Grade Distributions}},",
    );
  });

  it("escapes BibTeX special characters in titles and normalizes accented keys", () => {
    const result = formatCitations({
      target: {
        kind: "course",
        title: "C# & C++: 100% Pure_Code {Intro}",
        listing: "COMP SCI 368",
      },
      url: "https://madgrades.com/courses/abcd",
      accessedAt: new Date("2026-01-05T00:00:00.000Z"),
    });

    expect(result.apa).toContain("Retrieved January 5, 2026");
    expect(result.bibtex).toContain(
      "title = {{COMP SCI 368: C\\# \\& C++: 100\\% Pure\\_Code \\{Intro\\} Grade Distributions}},",
    );
    expect(result.bibtex).toContain("Accessed: 2026-01-05.");
  });

  it("never emits em-dashes in APA or BibTeX output", () => {
    const result = formatCitations({
      target: {
        kind: "course",
        title: "Introduction to Algorithms",
        listing: "COMP SCI 577",
      },
      url: "https://madgrades.com/courses/gxsj",
      accessedAt: fixedDate,
    });

    expect(result.apa).not.toContain("\u2014");
    expect(result.bibtex).not.toContain("\u2014");
  });
});
