import {
  buildCases,
  isException,
  sample,
  seededRandom,
  v1Query,
  type Catalog,
} from "./cases.ts";

const catalog: Catalog = {
  courses: [
    {
      uuid: "aaaa-1",
      code: "gxsj",
      legacy: false,
      teaching: { instructorId: "0006043085", termCode: 1244 },
    },
    { uuid: "bbbb-2", code: "gmup", legacy: true, teaching: undefined },
  ],
  instructors: [{ id: "6043085", name: "MARC RENAULT" }],
  subjects: [
    { code: "266", name: "Computer Sciences" },
    { code: "600", name: "Mathematics" },
  ],
};

describe("v1Query", () => {
  it("writes arrays with indexes as qs did, brackets encoded", () => {
    expect(
      v1Query({ query: "psych 202", subjects: ["266", "600"], page: 2 }),
    ).toBe("?query=psych%20202&subjects%5B0%5D=266&subjects%5B1%5D=600&page=2");
  });

  it("leaves brackets raw for v1's sort menu and skips unset values", () => {
    expect(
      v1Query({ subjects: ["266"], sort: undefined, order: "desc" }, false),
    ).toBe("?subjects[0]=266&order=desc");
  });

  it("is empty with nothing set", () => {
    expect(v1Query({ page: undefined })).toBe("");
  });
});

describe("sample", () => {
  it("picks the same items for the same seed, without repeats", () => {
    const items = Array.from({ length: 100 }, (_, i) => i);
    const first = sample(items, 10, seededRandom(633));
    expect(sample(items, 10, seededRandom(633))).toEqual(first);
    expect(new Set(first).size).toBe(10);
    expect(sample(items, 10, seededRandom(634))).not.toEqual(first);
  });

  it("returns every item when asked for more than there are", () => {
    expect(sample([1, 2, 3], 5, seededRandom(1)).sort()).toEqual([1, 2, 3]);
  });
});

describe("buildCases", () => {
  const cases = buildCases(catalog, 633);
  const find = (path: string) => cases.find((c) => c.path === path);

  it("is the same for the same seed", () => {
    expect(buildCases(catalog, 633)).toEqual(cases);
  });

  it("covers every v1 route", () => {
    for (const path of [
      "/",
      "/about",
      "/search",
      "/toggle_dev",
      "/explore",
      "/explore/course",
      "/explore/instructor",
      "/explore/subject",
    ]) {
      expect(find(path), path).toBeDefined();
    }
  });

  it("expects a course UUID to land on course-db's code for it", () => {
    expect(find("/courses/bbbb-2")).toEqual({
      category: "courses (replaced UUID)",
      path: "/courses/bbbb-2",
      expect: {
        kind: "redirect",
        to: { kind: "course", code: "gmup" },
        params: {},
        mentions: [],
      },
    });
  });

  it("keeps v1's course filters and maps compareWith to the other course's code", () => {
    expect(
      find("/courses/aaaa-1?instructorId=6043085&termCode=1244")?.expect,
    ).toMatchObject({
      params: { instructorId: ["6043085"], termCode: ["1244"] },
    });
    expect(find("/courses/aaaa-1?compareWith=bbbb-2")?.expect).toMatchObject({
      to: { kind: "course", code: "gxsj" },
      params: { compareWith: ["gmup"] },
    });
  });

  it("expects filter pages to show the filter's name", () => {
    expect(find("/search?instructors%5B0%5D=6043085")?.expect).toEqual({
      kind: "page",
      mentions: ["MARC RENAULT"],
    });
    expect(find("/search?subjects%5B0%5D=266")?.expect).toEqual({
      kind: "page",
      mentions: ["Computer Sciences"],
    });
  });

  it("marks only the listed exceptions", () => {
    expect(cases.filter((c) => isException(c.path)).map((c) => c.path)).toEqual(
      ["/toggle_dev"],
    );
  });
});
