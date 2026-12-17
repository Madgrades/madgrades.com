import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import type { Term } from "../../domain/terms/term.ts";
import { withLocale } from "../../i18n/i18n.ts";
import CourseCues from "./course-cues.astro";

const term = (code: number, season: Term["season"], year: number): Term => ({
  code,
  season,
  year,
  label: `${season === "fall" ? "Fall" : "Spring"} ${String(year)}`,
});

describe("CourseCues", () => {
  it("shows how often, last term and size without a redundant level chip", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCues, {
      props: {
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
    expect(html).not.toContain("500-level");
    expect(html).toContain("Fall &amp; Spring");
    expect(html).toContain("Last taught Fall 2026");
    expect(html).toContain("~810 students graded/yr");
  });

  it("gives a course not given lately its grades in all, in place of a yearly figure", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCues, {
      props: {
        cues: {
          grades: gradesFromCounts({
            A: 100,
            AB: 80,
            B: 70,
            BC: 30,
            C: 20,
            D: 8,
            F: 4,
          }),
          lastTerm: term(1002, "fall", 1999),
          recentTerms: [],
          gradedPerYear: 0,
        },
      },
    });
    expect(html).toContain("Not offered since Fall 1999");
    expect(html).toContain("312 grades in all");
    expect(html).not.toContain("graded/yr");
  });

  it("says a term page's count in place of the yearly figure or grades in all", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCues, {
      props: {
        cues: {
          grades: gradesFromCounts({
            A: 100,
            AB: 0,
            B: 50,
            BC: 0,
            C: 0,
            D: 0,
            F: 0,
          }),
          lastTerm: term(1002, "fall", 1999),
          recentTerms: [],
          gradedPerYear: 0,
        },
        termGraded: { count: 1412, term: "Fall 1999" },
      },
    });
    expect(html).toContain("1,412 grades in Fall 1999");
    expect(html).not.toContain("grades in all");
    expect(html).not.toContain("graded/yr");
  });

  it("says a course gave no A to F grades in the term, not 0 graded", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCues, {
      props: {
        cues: {
          grades: noGrades,
          lastTerm: term(1204, "spring", 2020),
          recentTerms: [],
          gradedPerYear: 0,
        },
        termGraded: { count: 0, term: "Spring 2020" },
      },
    });
    expect(html).toContain("No A to F grades in Spring 2020");
    expect(html).not.toMatch(/\b0 grades?\b/);
  });

  it("shows Not offered recently with last term for dormant courses and Offered occasionally for irregular ones", async () => {
    const container = await AstroContainer.create();
    const dormantHtml = await container.renderToString(CourseCues, {
      props: {
        cues: {
          grades: noGrades,
          lastTerm: term(1182, "fall", 2017),
          recentTerms: [],
          gradedPerYear: 0,
        },
      },
    });
    expect(dormantHtml).toContain("Not offered since Fall 2017");

    const irregularHtml = await container.renderToString(CourseCues, {
      props: {
        cues: {
          grades: noGrades,
          lastTerm: term(1264, "spring", 2026),
          recentTerms: [term(1252, "fall", 2024), term(1264, "spring", 2026)],
          gradedPerYear: 40,
        },
      },
    });
    expect(irregularHtml).toContain("Offered occasionally");
  });

  it("leaves out what it doesn't know", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCues, {
      props: {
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

  it("translates the last term name in Spanish and Simplified Chinese", async () => {
    const container = await AstroContainer.create();
    const activeProps = {
      cues: {
        grades: noGrades,
        lastTerm: term(1272, "fall", 2026),
        recentTerms: [
          term(1252, "fall", 2024),
          term(1254, "spring", 2025),
          term(1262, "fall", 2025),
          term(1264, "spring", 2026),
        ],
        gradedPerYear: 200,
      },
    };
    const dormantProps = {
      cues: {
        grades: noGrades,
        lastTerm: term(1192, "fall", 2018),
        recentTerms: [],
        gradedPerYear: 0,
      },
    };

    const esActive = await withLocale("es", () =>
      container.renderToString(CourseCues, { props: activeProps }),
    );
    expect(esActive).toContain(
      'title="Impartido por última vez en Otoño 2026"',
    );
    expect(esActive).toContain(">Otoño 2026<");
    expect(esActive).not.toContain("Fall 2026");

    const zhActive = await withLocale("zh-CN", () =>
      container.renderToString(CourseCues, { props: activeProps }),
    );
    expect(zhActive).toContain('title="最近开课：2026年秋季"');
    expect(zhActive).toContain(">2026年秋季<");
    expect(zhActive).not.toContain("Fall 2026");

    const esDormant = await withLocale("es", () =>
      container.renderToString(CourseCues, { props: dormantProps }),
    );
    expect(esDormant).toContain(
      'title="Impartido por última vez en Otoño 2018"',
    );
    expect(esDormant).toContain("No se ofrece desde Otoño 2018");
    expect(esDormant).not.toContain("Fall 2018");

    const zhDormant = await withLocale("zh-CN", () =>
      container.renderToString(CourseCues, {
        props: { ...dormantProps, lastTaughtCue: true },
      }),
    );
    expect(zhDormant).toContain('title="最近开课：2018年秋季"');
    expect(zhDormant).toContain("最近开课：2018年秋季");
    expect(zhDormant).not.toContain("Fall 2018");
  });
});
