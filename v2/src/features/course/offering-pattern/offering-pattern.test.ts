import { experimental_AstroContainer as AstroContainer } from "astro/container";
import OfferingPattern from "./offering-pattern.astro";
import { summarizeOfferings } from "./offering-pattern.ts";

describe("summarizeOfferings", () => {
  it("groups up to the latest five years with Fall/Spring counts and cadence", () => {
    const terms = [
      { season: "spring", year: 2026 },
      { season: "fall", year: 2025 },
      { season: "spring", year: 2025 },
      { season: "summer", year: 2025 },
      { season: "fall", year: 2024 },
      { season: "spring", year: 2024 },
      { season: "fall", year: 2023 },
      { season: "spring", year: 2023 },
      { season: "fall", year: 2022 },
      { season: "spring", year: 2022 },
      { season: "fall", year: 2020 },
    ] as const;

    const summary = summarizeOfferings(terms);
    expect(summary.years).toHaveLength(5);
    expect(summary.years[0]).toEqual({
      year: 2026,
      spring: true,
      summer: false,
      fall: false,
    });
    expect(summary.cadence).toBe("every-term");
    expect(summary.fallSpringOffered).toBe(9);
    expect(summary.fallSpringTotal).toBe(10);
  });

  it("renders a five-year grid without GPA numbers", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferingPattern, {
      props: {
        terms: [
          { season: "fall", year: 2025 },
          { season: "spring", year: 2025 },
          { season: "fall", year: 2024 },
          { season: "spring", year: 2024 },
        ],
      },
    });
    expect(html).toContain("When it is offered");
    expect(html).toContain("Fall &amp; Spring");
    expect(html).toContain("4 of the last 4 Fall and Spring terms");
    expect(html).not.toMatch(/\b[0-4]\.\d\d\b/);
  });
});
