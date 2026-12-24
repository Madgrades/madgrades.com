import { flagRegistry } from "../../src/site/flags/flag-registry.ts";
import {
  isCrawler,
  parseLabsCookie,
} from "../../src/site/flags/flag-evaluation.ts";
import {
  defaultQuotas,
  everyLabsExperiment,
  linkCheckUserAgent,
  nextPage,
  noneLoaded,
  pageKind,
  sitemapSubjectPaths,
  type PageKind,
} from "./page-sample.ts";

describe("pageKind", () => {
  it.each([
    ["/subjects/266/computer-sciences", "subject"],
    ["/subjects/266", "subject"],
    ["/courses/dfpf/introduction-to-computing", "course"],
    ["/courses/dfpf", "course"],
    ["/courses/dfpf/prerequisites", "prerequisites"],
    ["/courses/dfpf/introduction-to-computing/prerequisites", "prerequisites"],
    ["/instructors/kvme/jeff-henriques", "instructor"],
    ["/instructors/kvme", "instructor"],
    ["/instructors/0006461067", "instructor"],
    ["/instructors/0006461067/jane-doe", "instructor"],
    ["/majors/zoology-bs", "major"],
  ] as const)("%s is a %s page", (path, kind) => {
    expect(pageKind(path)).toBe(kind);
  });

  it.each([
    "/",
    "/subjects",
    "/subjects/abc",
    "/courses",
    "/courses/dfpf.md",
    "/courses/dfpf/a/b",
    "/instructors",
    "/majors",
    "/majors/a/b",
    "/instructors/kv-me",
    "/sources/pdf/1264.pdf",
    "/courses/dfpf/",
  ])("%s is none of them", (path) => {
    expect(pageKind(path)).toBeUndefined();
  });
});

describe("nextPage", () => {
  const always = (value: number) => () => value;
  const frontier = (entries: [PageKind, string[]][]) => new Map(entries);

  it("takes the kind furthest below its quota", () => {
    expect(
      nextPage(
        frontier([
          ["subject", ["/subjects/1"]],
          ["course", ["/courses/a", "/courses/b"]],
        ]),
        { ...noneLoaded, subject: 2, course: 1 },
        defaultQuotas,
        always(0.99),
      ),
    ).toEqual({ kind: "course", path: "/courses/b" });
  });

  it("tops up from a kind past its quota once the others run dry", () => {
    expect(
      nextPage(
        frontier([["subject", ["/subjects/1"]]]),
        { ...noneLoaded, subject: defaultQuotas.subject },
        defaultQuotas,
        always(0),
      ),
    ).toEqual({ kind: "subject", path: "/subjects/1" });
  });

  it("prefers a kind under quota over one past it", () => {
    expect(
      nextPage(
        frontier([
          ["subject", ["/subjects/1"]],
          ["major", ["/majors/x"]],
        ]),
        { ...noneLoaded, subject: defaultQuotas.subject, major: 20 },
        defaultQuotas,
        always(0),
      ),
    ).toEqual({ kind: "major", path: "/majors/x" });
  });

  it("is undefined when nothing waits", () => {
    expect(
      nextPage(
        frontier([["course", []]]),
        noneLoaded,
        defaultQuotas,
        always(0),
      ),
    ).toBeUndefined();
  });

  it("samples about 200 pages by default", () => {
    expect(Object.values(defaultQuotas).reduce((a, b) => a + b)).toBe(200);
  });
});

describe("sitemapSubjectPaths", () => {
  it("lists the subject pages only", () => {
    expect(
      sitemapSubjectPaths(`<urlset>
  <url><loc>https://beta.madgrades.com/</loc></url>
  <url><loc>https://beta.madgrades.com/subjects</loc></url>
  <url><loc>https://beta.madgrades.com/subjects/102/air-force</loc></url>
  <url><loc> https://beta.madgrades.com/subjects/104/african </loc></url>
  <url><loc>not a url</loc></url>
</urlset>`),
    ).toEqual(["/subjects/102/air-force", "/subjects/104/african"]);
  });
});

describe("the site sees the check as a visitor with every Labs experiment", () => {
  it("is not taken for a crawler, which gets no Labs pages", () => {
    expect(isCrawler(linkCheckUserAgent)).toBe(false);
  });

  it("turns on Majors and prerequisites", () => {
    const names = parseLabsCookie(everyLabsExperiment(flagRegistry));
    expect(names).toContain("majors");
    expect(names).toContain("prerequisites");
  });
});
