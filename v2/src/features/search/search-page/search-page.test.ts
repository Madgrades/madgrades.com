import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import { catalogNotes } from "../../../domain/program/catalog-notes.ts";
import type { CourseCardView } from "../../../domain/listing/list-views.ts";
import type { Term } from "../../../domain/terms/term.ts";
import type { SearchResults } from "../load-search.ts";
import type { SearchQuery } from "../search-query.ts";
import SearchPage from "./search-page.astro";

const latestTerm: Term = {
  code: 1272,
  season: "fall",
  year: 2026,
  label: "Fall 2026",
};

function makeQuery(overrides: Partial<SearchQuery> = {}): SearchQuery {
  return {
    query: "",
    page: 1,
    subjects: [],
    instructors: [],
    sort: "relevance",
    compareWith: undefined,
    levels: [],
    termCode: undefined,
    offering: undefined,
    designations: [],
    ...overrides,
  };
}

function makeResults(overrides: Partial<SearchResults> = {}): SearchResults {
  return {
    total: 42,
    pages: 2,
    courses: [],
    exactMatches: [],
    subjects: [{ id: "600", label: "Mathematics" }],
    instructors: [],
    compareCourse: undefined,
    correctedQuery: undefined,
    matchingInstructors: [],
    designations: [],
    ...overrides,
  };
}

async function render(
  query: SearchQuery,
  results: SearchResults = makeResults(),
  term: Term | undefined = latestTerm,
  majors = false,
): Promise<string> {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(SearchPage, {
    props: {
      query,
      results,
      matches: { subjects: [], instructors: [] },
      majors,
      latestTerm: term,
    },
  });
}

describe("SearchPage quick filters and FilterChips", () => {
  it("toggles 100s to 500s quick filters as combinable multi-select links", async () => {
    const html = await render(makeQuery({ levels: [300] }));
    // Tapping 200s adds 200 alongside 300.
    expect(html).toContain('href="/search?level=200&amp;level=300"');
    // Tapping active 300s removes 300.
    expect(html).toMatch(
      /href="\/search"[^>]*aria-current="true"[^>]*>[\s\S]*?<span[^>]*>300s<\/span>[\s\S]*?<svg class="icon/,
    );
    // 300s is not duplicated in FilterChips when the quick strip is visible.
    expect(html).not.toContain('aria-label="Remove filter 300s"');
    // FilterSheetButton still reflects the active filter count.
    expect(html).toContain("1 filter on");
  });

  it("removes only the tapped level when multiple quick levels are active", async () => {
    const html = await render(makeQuery({ levels: [200, 300] }));
    // Active 200s removes only 200, leaving 300.
    expect(html).toMatch(
      /href="\/search\?level=300"[^>]*aria-current="true"[^>]*>[\s\S]*?<span[^>]*>200s<\/span>/,
    );
    // Active 300s removes only 300, leaving 200.
    expect(html).toMatch(
      /href="\/search\?level=200"[^>]*aria-current="true"[^>]*>[\s\S]*?<span[^>]*>300s<\/span>/,
    );
    // Tapping 400s adds 400 alongside 200 and 300.
    expect(html).toContain(
      'href="/search?level=200&amp;level=300&amp;level=400"',
    );
    expect(html).not.toContain("chips-row");
  });

  it("deduplicates Offered latestTerm and 100s-500s from FilterChips while keeping other filters", async () => {
    const html = await render(
      makeQuery({
        subjects: ["600"],
        levels: [200, 600, 700],
        termCode: latestTerm.code,
        offering: "fall",
      }),
    );
    // Quick-strip items are omitted from FilterChips.
    expect(html).not.toContain('aria-label="Remove filter 200s"');
    expect(html).not.toContain('aria-label="Remove filter Offered Fall 2026"');
    // Non-quick-strip filters stay in FilterChips.
    expect(html).toContain('aria-label="Remove filter Mathematics"');
    expect(html).toContain('aria-label="Remove filter 600s"');
    expect(html).toContain('aria-label="Remove filter 700+"');
    expect(html).toContain('aria-label="Remove filter Usually fall"');
  });

  it("keeps non-latest term in FilterChips when browse quick strip is visible", async () => {
    const html = await render(makeQuery({ termCode: 1252 }));
    expect(html).toContain('aria-label="Remove filter Offered 1252"');
  });

  it("keeps levels and latestTerm in FilterChips when a search query hides quick filters", async () => {
    const html = await render(
      makeQuery({
        query: "calculus",
        levels: [200],
        termCode: latestTerm.code,
      }),
    );
    expect(html).not.toContain('class="quick-filters"');
    expect(html).toContain('aria-label="Remove filter 200s"');
    expect(html).toContain('aria-label="Remove filter Offered Fall 2026"');
  });

  it("puts active pills first in canonical order, then inactive pills", async () => {
    const html = await render(
      makeQuery({ levels: [500, 200], termCode: latestTerm.code }),
    );
    const labels = [
      ...html.matchAll(
        /class="quick-filter[^"]*"[^>]*>(?:\s*<svg[\s\S]*?<\/svg>)?\s*<span[^>]*>([^<]+)<\/span>/g,
      ),
    ].map((match) => match[1]);
    expect(labels).toEqual([
      "Offered Fall 2026",
      "200s",
      "500s",
      "All courses",
      "100s",
      "300s",
      "400s",
    ]);
  });

  it("keeps the canonical order when nothing but All courses is on", async () => {
    const html = await render(makeQuery());
    const labels = [
      ...html.matchAll(
        /class="quick-filter[^"]*"[^>]*>(?:\s*<svg[\s\S]*?<\/svg>)?\s*<span[^>]*>([^<]+)<\/span>/g,
      ),
    ].map((match) => match[1]);
    expect(labels).toEqual([
      "All courses",
      "Offered Fall 2026",
      "100s",
      "200s",
      "300s",
      "400s",
      "500s",
    ]);
  });

  it("does not show a close icon on All courses when active", async () => {
    const html = await render(makeQuery());
    expect(html).toMatch(
      /class="quick-filter[^"]*"[^>]*aria-current="true"[^>]*>[\s\S]*?<span[^>]*>All courses<\/span>\s*<\/a>/,
    );
  });

  it("intersects rendered subject chips with valid API subjects", async () => {
    const html = await render(
      makeQuery({ subjects: ["600", "999999"] }),
      makeResults({ subjects: [{ id: "600", label: "Mathematics" }] }),
    );
    expect(html).toContain('aria-label="Remove filter Mathematics"');
    expect(html).not.toContain('aria-label="Remove filter 999999"');
    expect(html).toContain("1 filter on");
  });
});

describe("SearchPage exact matches", () => {
  const card = (code: string, title: string): CourseCardView => ({
    id: `${code}-id`,
    code,
    title,
    codes: [`${title.toUpperCase()} ${code}`],
    cues: {
      grades: { kind: "none" },
      lastTerm: undefined,
      recentTerms: [],
      gradedPerYear: 0,
    },
  });

  it("shows the course a subject and number name as the match, then the others with their count", async () => {
    const html = await render(
      makeQuery({ query: "bio 130" }),
      makeResults({
        exactMatches: [card("gbot", "General Botany")],
        courses: [card("vhis", "Veterinary Histology")],
        total: 855,
      }),
    );
    expect(html).toContain("Exact match for “bio 130”");
    expect(html).toContain("855 other courses");
    expect(html).not.toContain("855 courses for");
    expect(html.indexOf("General Botany")).toBeLessThan(
      html.indexOf("855 other courses"),
    );
    expect(html.indexOf("855 other courses")).toBeLessThan(
      html.indexOf("Veterinary Histology"),
    );
  });

  it("keeps the usual count without an exact match", async () => {
    const html = await render(
      makeQuery({ query: "bio 103" }),
      makeResults({ courses: [card("phys", "General Physics")], total: 863 }),
    );
    expect(html).toContain("863 courses for “bio 103”");
    expect(html).not.toContain("Exact match");
  });

  it("shows no empty state when the exact match is the only course", async () => {
    const html = await render(
      makeQuery({ query: "cs 577" }),
      makeResults({
        exactMatches: [card("gxsj", "Introduction to Algorithms")],
        courses: [],
        total: 0,
        pages: 1,
      }),
    );
    expect(html).toContain("Exact match for “cs 577”");
    expect(html).not.toContain("other courses");
    expect(html).not.toContain('class="empty-state');
  });
});

describe("SearchPage for a catalog designation's list", () => {
  const genEd = {
    slug: "core-gened/social-and-behavioral-science",
    category: "Core GenEd",
    value: "Social & Behavioral Science",
    courseCount: 691,
  };
  const listQuery = (overrides: Partial<SearchQuery> = {}) =>
    makeQuery({ designations: [genEd.slug], ...overrides });

  it("heads the list with its tag and how many match", async () => {
    const html = await render(
      listQuery(),
      makeResults({ designations: [genEd], subjects: [], total: 691 }),
    );
    expect(html).toMatch(
      /<h1[^>]*>Courses tagged Core GenEd: Social &amp; Behavioral Science<\/h1>/,
    );
    expect(html).toMatch(/class="designation-count[^"]*"[^>]*>691 courses</);
    // Cited once, like the course page's catalog line.
    expect(html).toContain("Course designations: current course catalog");
    expect(html).toContain(
      'href="/sources/guide/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf"',
    );
    expect(html).not.toMatch(/(?<!\(the )\bGuide\b/);
  });

  it("counts the courses left after the other filters", async () => {
    const html = await render(
      listQuery({ levels: [200] }),
      makeResults({ designations: [genEd], subjects: [], total: 12 }),
    );
    expect(html).toMatch(/class="designation-count[^"]*"[^>]*>12 courses</);
  });

  it("shows the designation as a removable chip that keeps the other filters", async () => {
    const html = await render(
      listQuery({ levels: [600], sort: "number" }),
      makeResults({ designations: [genEd], subjects: [] }),
    );
    expect(html).toContain(
      'aria-label="Remove filter Core GenEd: Social &amp; Behavioral Science"',
    );
    expect(html).toContain('href="/search?level=600&amp;sort=number"');
    // Pages and the filter form keep the list.
    expect(html).toContain(
      'href="/search?level=600&amp;designation=core-gened%2Fsocial-and-behavioral-science&amp;sort=number&amp;page=2"',
    );
    expect(html).toMatch(
      /<input type="hidden" name="designation" value="core-gened\/social-and-behavioral-science"/,
    );
  });

  it("offers the search page's sorts and no GPA sort", async () => {
    const html = await render(
      listQuery(),
      makeResults({ designations: [genEd], subjects: [] }),
    );
    expect(html).toContain("Most graded");
    expect(html).toContain("Number (lowest first)");
    expect(html).not.toMatch(/GPA/);
  });

  describe("with every designation listed (Labs)", () => {
    const humanities = {
      slug: "breadth/humanities",
      category: "Breadth",
      value: "Humanities",
      courseCount: 619,
    };
    const literature = {
      slug: "breadth/literature",
      category: "Breadth",
      value: "Literature",
      courseCount: 366,
    };
    const advanced = {
      slug: "level/advanced",
      category: "Level",
      value: "Advanced",
      courseCount: 1500,
    };
    const allDesignations = [advanced, genEd, humanities, literature];

    it("checks a link's designation in the panel instead of hiding it", async () => {
      const html = await render(
        listQuery(),
        makeResults({ designations: [genEd], subjects: [], allDesignations }),
      );
      expect(html).toContain("Course catalog tags");
      expect(html).toMatch(
        /type="checkbox" name="designation" value="core-gened\/social-and-behavioral-science" checked/,
      );
      expect(html).toMatch(
        /type="checkbox" name="designation" value="breadth\/humanities"(?! checked)/,
      );
      expect(html).not.toContain('type="hidden" name="designation"');
      // The checked group starts open; the others start closed.
      expect(html).toMatch(
        /<details class="tag-group[^"]*" open>[\s\S]*?Core GenEd/,
      );
      expect(html).toMatch(/<details class="tag-group[^"]*">[\s\S]*?Breadth/);
      expect(html).toContain(
        "What these tags mean: 2026\u2060–\u206027 course catalog, pages 4\u2060–\u20606",
      );
    });

    it("heads two groups' choices as alternatives within and all across", async () => {
      const html = await render(
        makeQuery({
          designations: [humanities.slug, advanced.slug, literature.slug],
        }),
        makeResults({
          designations: [humanities, advanced, literature],
          subjects: [],
          allDesignations,
        }),
      );
      expect(html).toMatch(
        /<h1[^>]*>Courses tagged Breadth: Humanities or Literature and Level: Advanced<\/h1>/,
      );
      expect(html).toContain(">2 selected<");
      expect(html).toContain(">1 selected<");
    });

    it("keeps a link's designations hidden when the API lists none", async () => {
      const html = await render(
        listQuery(),
        makeResults({
          designations: [genEd],
          subjects: [],
          allDesignations: [],
        }),
      );
      expect(html).not.toContain("Course catalog tags");
      expect(html).toMatch(
        /<input type="hidden" name="designation" value="core-gened\/social-and-behavioral-science"/,
      );
    });

    it("clears the designations with the other filters", async () => {
      const html = await render(
        listQuery({ levels: [300] }),
        makeResults({ designations: [genEd], subjects: [], allDesignations }),
      );
      expect(html).toMatch(/class="clear-link[^"]*"[^>]*href="\/search"/);
    });
  });

  it("keeps the count as the heading without a designation", async () => {
    const html = await render(makeQuery(), makeResults({ total: 42 }));
    expect(html).toMatch(/<h1[^>]*>42 courses<\/h1>/);
    expect(html).not.toContain("designation-heading");
  });
});

describe("SearchPage catalog tags the words name (Labs)", () => {
  const commB = {
    slug: "comm-qr/communication-b",
    category: "Comm QR",
    value: "Communication B",
    courseCount: 104,
  };
  const page = async (query: Partial<SearchQuery>, catalogTags = true) => {
    const renderers = await loadRenderers([getContainerRenderer()]);
    const container = await AstroContainer.create({ renderers });
    return container.renderToString(SearchPage, {
      props: {
        query: makeQuery({ query: "comm b", ...query }),
        results: makeResults({
          matchingDesignations: [commB],
          matchingDesignationsLead: true,
        }),
        matches: {
          subjects: [
            {
              code: "1",
              name: "Comparative Biosciences",
              abbreviation: "COMP BIO",
              graded: 1,
              averageGraded: 1,
              gpa: undefined,
            },
          ],
          instructors: [],
        },
        catalogTags,
        latestTerm,
      },
    });
  };

  it("offers a tag named outright first, without the words that named it", async () => {
    const html = await page({});
    expect(html).toMatch(
      /href="\/search\?designation=comm-qr%2Fcommunication-b"[\s\S]*?Communication B[\s\S]*?104 courses/,
    );
    expect(html.indexOf("Communication B")).toBeLessThan(
      html.indexOf("Comparative Biosciences"),
    );
  });

  it("keeps the other filters, and no count that they would change", async () => {
    const html = await page({
      levels: [100],
      designations: ["ethnic-st/ethnic-studies"],
    });
    expect(html).toContain(
      'href="/search?level=100&amp;designation=ethnic-st%2Fethnic-studies&amp;designation=comm-qr%2Fcommunication-b"',
    );
    expect(html).not.toContain("104 courses");
  });

  it("shows none without the flag, picked already, or while comparing", async () => {
    for (const html of [
      await page({}, false),
      await page({ designations: [commB.slug] }),
      await page({ compareWith: "gxsj" }),
    ]) {
      expect(html).not.toContain("104 courses");
    }
  });
});

describe("SearchPage majors (Labs)", () => {
  const majors = (lead: boolean) =>
    makeResults({
      matchingInstructors: [
        {
          id: "i1",
          code: "vzghw",
          name: "MARC RENAULT",
          firstTerm: undefined,
          lastTerm: undefined,
        },
      ],
      majors: {
        majors: [
          {
            slug: "computer-sciences-bs",
            name: "Computer Sciences, BS",
            degree: "BS",
            school: "College of Letters & Science",
            page: undefined,
            notes: catalogNotes("", "computer-sciences-bs"),
          },
        ],
        lead,
      },
    });
  const query = makeQuery({ query: "bs comp sci" });
  /** The groups above the courses, by their labels, in order. */
  const groups = (html: string) =>
    [...html.matchAll(/<nav class="group[^"]*" aria-label="([^"]+)"/g)].map(
      (match) => match[1],
    );

  it("links the majors the words name, with the school, before the instructors when they lead", async () => {
    const html = await render(query, majors(true), latestTerm, true);
    expect(html).toContain('href="/majors/computer-sciences-bs"');
    expect(html).toContain("College of Letters &amp; Science");
    expect(groups(html)).toEqual(["Majors", "Instructors"]);
  });

  it("puts majors named outright before tags named outright, as the box does", async () => {
    const renderers = await loadRenderers([getContainerRenderer()]);
    const container = await AstroContainer.create({ renderers });
    const html = await container.renderToString(SearchPage, {
      props: {
        query,
        results: makeResults({
          majors: majors(true).majors,
          matchingDesignations: [
            {
              slug: "ethnic-st/ethnic-studies",
              category: "Ethnic St",
              value: "Ethnic Studies",
              courseCount: 217,
            },
          ],
          matchingDesignationsLead: true,
        }),
        matches: { subjects: [], instructors: [] },
        majors: true,
        catalogTags: true,
        latestTerm,
      },
    });
    expect(groups(html)).toEqual(["Majors", "Catalog tags"]);
  });

  it("links every matching major when there may be more than shown", async () => {
    const five = (count: number) => {
      const view = majors(false);
      const [first] = view.majors?.majors ?? [];
      return first === undefined
        ? view
        : {
            ...view,
            majors: {
              lead: false,
              majors: Array.from({ length: count }, (_, i) => ({
                ...first,
                slug: `major-${String(i)}`,
              })),
            },
          };
    };
    const all = 'href="/majors?q=bs+comp+sci"';
    expect(await render(query, five(5), latestTerm, true)).toContain(all);
    expect(await render(query, five(4), latestTerm, true)).not.toContain(all);
    expect(await render(query, five(5))).not.toContain(all);
  });

  it("puts them after the instructors otherwise", async () => {
    const html = await render(query, majors(false), latestTerm, true);
    expect(groups(html)).toEqual(["Instructors", "Majors"]);
  });

  it("shows none without the flag or while picking a course to compare", async () => {
    expect(await render(query, majors(true))).not.toContain("/majors/");
    expect(
      await render(
        makeQuery({ query: "bs comp sci", compareWith: "rqtd" }),
        majors(true),
        latestTerm,
        true,
      ),
    ).not.toContain("/majors/");
  });
});
