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
      spring: { status: "offered" },
      summer: { status: "not-offered" },
      fall: { status: "not-offered" },
    });
    expect(summary.hasMissingData).toBe(false);
    expect(summary.cadence).toBe("every-term");
  });

  it("renders a five-year grid without GPA numbers and matches tooltip year count", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferingPattern, {
      props: {
        terms: [
          { season: "spring", year: 2026 },
          { season: "fall", year: 2025 },
          { season: "spring", year: 2025 },
          { season: "fall", year: 2024 },
          { season: "spring", year: 2024 },
          { season: "fall", year: 2023 },
          { season: "fall", year: 2022 },
          { season: "fall", year: 2021 },
        ],
      },
    });
    expect(html).toContain("When it&#39;s offered");
    expect(html).toContain("Fall &amp; Spring");
    expect(html).toContain(
      "Based on the last 5 academic years of course schedules.",
    );
    expect(html).not.toContain("Fall and Spring terms");
    expect(html).not.toMatch(/\b[0-4]\.\d\d\b/);
  });

  it("uses singular year wording in the tooltip when only one year is shown", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferingPattern, {
      props: {
        terms: [{ season: "fall", year: 2025 }],
        currentYear: 2026,
      },
    });
    expect(html).toContain(
      "Based on the last academic year of course schedules.",
    );
  });

  it("shows Not offered recently with last term when a dormant course has 0 offerings in the last 3 catalog years", async () => {
    // Matches dormant courses like cglj (offered 2021-2023, not in 2024-2026).
    const dormantTerms = [
      { code: 1222, season: "fall" as const, year: 2021 },
      { code: 1232, season: "fall" as const, year: 2022 },
      { code: 1234, season: "spring" as const, year: 2023 },
    ];
    const summary = summarizeOfferings(dormantTerms, 2026);
    expect(summary.cadence).toBeUndefined();
    expect(summary.lastTerm).toEqual({ season: "spring", year: 2023 });
    expect(summary.years).toHaveLength(3);

    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferingPattern, {
      props: {
        terms: dormantTerms,
        currentYear: 2026,
      },
    });
    expect(html).toContain('class="op-cadence ');
    expect(html).toContain("Not offered since Spring 2023");
    expect(html).toContain(
      "Based on the last 3 academic years of course schedules.",
    );
  });

  it("renders Offered occasionally for active irregular courses", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferingPattern, {
      props: {
        terms: [
          { season: "fall", year: 2024 },
          { season: "spring", year: 2026 },
        ],
        currentYear: 2026,
      },
    });
    expect(html).toContain("Offered occasionally");
  });

  it("classifies mixed recent offerings as occasionally and pure seasons accurately", () => {
    expect(
      summarizeOfferings(
        [
          { season: "fall", year: 2024 },
          { season: "fall", year: 2025 },
          { season: "spring", year: 2026 },
        ],
        2026,
      ).cadence,
    ).toBe("occasionally");

    expect(
      summarizeOfferings(
        [
          { season: "fall", year: 2024 },
          { season: "fall", year: 2025 },
        ],
        2026,
      ).cadence,
    ).toBe("fall");

    expect(
      summarizeOfferings(
        [
          { season: "spring", year: 2025 },
          { season: "spring", year: 2026 },
        ],
        2026,
      ).cadence,
    ).toBe("spring");

    expect(
      summarizeOfferings(
        [
          { season: "summer", year: 2024 },
          { season: "summer", year: 2025 },
        ],
        2026,
      ).cadence,
    ).toBe("summer");
  });

  it("links offered cells to ?termCode while leaving unoffered cells as text", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferingPattern, {
      props: {
        terms: [
          { code: 1254, season: "spring", year: 2025 },
          { code: 1262, season: "fall", year: 2025 },
        ],
        currentYear: 2026,
        courseUrl: "/courses/gxsj/introduction-to-algorithms",
        selectedTermCode: 1262,
        instructorId: "0006043085",
      },
    });
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?instructorId=0006043085&amp;termCode=1254"',
    );
    expect(html).toContain('aria-label="Filter by Spring 2025"');
    // Active term clears termCode while preserving instructorId.
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?instructorId=0006043085"',
    );
    expect(html).toContain('aria-label="Showing Fall 2025, clear term filter"');
    expect(html).toContain('aria-current="true"');
    // Summer 2025 was not offered and remains a non-interactive span.
    expect(html).toMatch(/<span class="op-term[ "][^>]*>\s*Summer\s*<\/span>/);
  });

  it("marks terms absent from knownTerms as missing and shows the legend", async () => {
    const terms = [
      { code: 1264, season: "spring" as const, year: 2026 },
      { code: 1272, season: "fall" as const, year: 2026 },
      { code: 1254, season: "spring" as const, year: 2025 },
      { code: 1262, season: "fall" as const, year: 2025 },
    ];
    // Summer 2026 is known (course not offered), while Summer 2025 is missing from the dataset.
    const knownTerms = [
      { season: "spring" as const, year: 2026 },
      { season: "summer" as const, year: 2026 },
      { season: "fall" as const, year: 2026 },
      { season: "spring" as const, year: 2025 },
      { season: "fall" as const, year: 2025 },
    ];
    const summary = summarizeOfferings(terms, 2026, knownTerms);
    expect(summary.hasMissingData).toBe(true);
    expect(summary.years[0]?.summer).toEqual({ status: "not-offered" });
    expect(summary.years[1]?.summer).toEqual({ status: "missing" });

    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferingPattern, {
      props: { terms, knownTerms, currentYear: 2026 },
    });
    expect(html).toContain('class="op-term missing');
    expect(html).toContain('title="Summer 2025: no data"');
    expect(html).toContain("Summer 2025: no data");
    expect(html).toContain("No data for shaded terms");
  });

  it("omits the missing-data legend when every displayed term is in knownTerms", async () => {
    const terms = [
      { code: 1254, season: "spring" as const, year: 2025 },
      { code: 1262, season: "fall" as const, year: 2025 },
    ];
    const knownTerms = [
      { season: "spring" as const, year: 2025 },
      { season: "summer" as const, year: 2025 },
      { season: "fall" as const, year: 2025 },
    ];
    const summary = summarizeOfferings(terms, 2026, knownTerms);
    expect(summary.hasMissingData).toBe(false);
    expect(summary.years[0]?.summer).toEqual({ status: "not-offered" });

    const container = await AstroContainer.create();
    const html = await container.renderToString(OfferingPattern, {
      props: { terms, knownTerms, currentYear: 2026 },
    });
    expect(html).not.toContain("op-term missing");
    expect(html).not.toContain("No data for shaded terms");
  });
});
