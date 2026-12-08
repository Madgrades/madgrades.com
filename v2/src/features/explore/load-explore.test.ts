import { describe, expect, it } from "vitest";
import type { ListQuery, VisitorApi } from "../../api/server/madgrades-api.ts";
import type { Instructor } from "../../domain/course/course.ts";
import type { InstructorView } from "../../domain/instructor/instructor-view.ts";
import { exploreQueryFromUrl } from "./explore-query.ts";
import { loadExplore, paged, type ExploreRow } from "./load-explore.ts";

const row = (
  key: string,
  averageGraded: number,
  graded: number,
  gpa?: number,
): ExploreRow => ({
  key,
  name: key,
  href: "",
  codes: [],
  averageGraded,
  graded,
  gpa,
});

describe("paged", () => {
  const rows = [row("a", 10, 100, 3), row("b", 30, 50), row("c", 20, 200, 2.5)];

  it("sorts by average grades either way", () => {
    expect(
      paged(rows, { sort: "count_avg", order: "desc", page: 1 }).rows.map(
        (r) => r.key,
      ),
    ).toEqual(["b", "c", "a"]);
    expect(
      paged(rows, { sort: "count_avg", order: "asc", page: 1 }).rows.map(
        (r) => r.key,
      ),
    ).toEqual(["a", "c", "b"]);
  });

  it("puts entries without a GPA last", () => {
    expect(
      paged(rows, { sort: "gpa", order: "asc", page: 1 }).rows.map(
        (r) => r.key,
      ),
    ).toEqual(["c", "a", "b"]);
  });

  it("pages by fifteen", () => {
    const many = Array.from({ length: 31 }, (_, i) => row(String(i), i, i));
    const third = paged(many, { sort: "gpa_total", order: "asc", page: 3 });
    expect(third.pages).toBe(3);
    expect(third.rows.map((r) => r.key)).toEqual(["30"]);
  });
});

describe("loadExplore's instructors", () => {
  const instructor = (id: string, graded: number): Instructor => ({
    id,
    code: "abcd",
    name: id,
    graded,
    averageGraded: 30,
    gpa: 3,
  });
  // Instructors by subject: "a" and "b" taught in 266, "b" and "c" in 320;
  // picked instructor 1 taught in 266, any other in 320.
  const bySubject: Readonly<Record<string, readonly Instructor[]>> = {
    '"subjects/266"': [instructor("a", 900), instructor("b", 800)],
    '"subjects/320"': [instructor("b", 800), instructor("c", 700)],
  };
  const fakeApi = (calls: string[], orders: string[]) =>
    ({
      subjects: () => Promise.resolve(new Map()),
      terms: () =>
        Promise.resolve(
          new Map([
            [1272, { code: 1272, season: "spring", year: 2027, label: "" }],
            [972, { code: 972, season: "fall", year: 1996, label: "" }],
          ]),
        ),
      instructors: (ids: readonly string[]) =>
        Promise.resolve(new Map(ids.map((id) => [id, instructor(id, 1)]))),
      listInstructors: (q: ListQuery) => {
        calls.push(q.filter);
        orders.push(q.orderBy);
        const seen = new Set<string>();
        const items = [...q.filter.matchAll(/subjects:("[^"]*")/g)]
          .flatMap((m) => bySubject[m[1] ?? ""] ?? [])
          .filter((i) => !seen.has(i.id) && seen.add(i.id));
        return Promise.resolve({ items, total: items.length });
      },
      instructorPage: (id: string) =>
        Promise.resolve({
          courses: [
            {
              course: {
                id: `course-of-${id}`,
                title: `Course of ${id}`,
                number: "300",
                subjectCodes: id === "0000000001" ? ["266"] : ["320"],
              },
              grades: {
                kind: "graded",
                counts: { A: 2, AB: 0, B: 2, BC: 0, C: 0, D: 0, F: 0 },
              },
              reports: 2,
              years: { first: 2024, last: 2025 },
            },
          ],
        } as unknown as InstructorView),
    }) as unknown as VisitorApi;
  const load = async (
    search: string,
    calls: string[] = [],
    orders: string[] = [],
  ) => {
    const params = new URLSearchParams(search);
    const picked = params
      .getAll("instructors")
      .map((id) => id.padStart(10, "0"));
    const known = new Map(picked.map((id) => [id, instructor(id, 1)]));
    const data = await loadExplore(
      fakeApi(calls, orders),
      exploreQueryFromUrl("instructor", params, known),
    );
    return data.rows.map((r) => r.key);
  };

  it("names the oldest term the totals count", async () => {
    const data = await loadExplore(
      fakeApi([], []),
      exploreQueryFromUrl("instructor", new URLSearchParams(), new Map()),
    );
    expect(data.firstTerm?.code).toBe(972);
  });

  it("filters by one subject through the API", async () => {
    const calls: string[] = [];
    expect(await load("subjects=320", calls)).toEqual(["b", "c"]);
    expect(calls).toEqual([
      'subjects:"subjects/320" AND graded >= 500 AND average_graded >= 25',
    ]);
  });

  it("matches several subjects in one call, as v1 did", async () => {
    const calls: string[] = [];
    expect(await load("subjects=266&subjects=320", calls)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(calls).toEqual([
      '(subjects:"subjects/266" OR subjects:"subjects/320") AND graded >= 500 AND average_graded >= 25',
    ]);
  });

  it("sorts by average grades through the API", async () => {
    const orders: string[] = [];
    await load("sort=count_avg&order=asc", [], orders);
    expect(orders).toEqual(["average_graded"]);
  });

  it("merges more subjects than one call takes", async () => {
    const many = Array.from(
      { length: 9 },
      (_, i) => `subjects=${String(300 + i)}`,
    );
    const calls: string[] = [];
    await load(["subjects=266", ...many].join("&"), calls);
    expect(calls).toHaveLength(2);
  });

  it("keeps picked instructors who taught in a picked subject", async () => {
    expect(await load("subjects=266&instructors=1&instructors=2")).toEqual([
      "0000000001",
    ]);
    expect(await load("instructors=1&instructors=2")).toEqual([
      "0000000001",
      "0000000002",
    ]);
  });

  it("links each instructor to their page", async () => {
    const data = await loadExplore(
      fakeApi([], []),
      exploreQueryFromUrl(
        "instructor",
        new URLSearchParams("subjects=320"),
        new Map(),
      ),
    );
    expect(data.rows.map((r) => r.href)).toEqual([
      "/instructors/abcd/b",
      "/instructors/abcd/c",
    ]);
  });

  it("links each subject to its page", async () => {
    const api = {
      subjects: () => Promise.resolve(new Map()),
      instructors: () => Promise.resolve(new Map()),
      terms: () => Promise.resolve(new Map()),
      listSubjects: () =>
        Promise.resolve({
          items: [
            {
              code: "266",
              name: "Computer Sciences",
              abbreviation: "COMP SCI",
              graded: 900,
              averageGraded: 30,
              gpa: 3,
            },
          ],
          total: 1,
        }),
    } as unknown as VisitorApi;
    const data = await loadExplore(
      api,
      exploreQueryFromUrl("subject", new URLSearchParams(), new Map()),
    );
    expect(data.rows.map((r) => r.href)).toEqual(["/subjects/266"]);
  });

  it("lists the courses picked instructors taught through the API, as v1", async () => {
    const filters: string[] = [];
    const api = {
      subjects: () => Promise.resolve(new Map()),
      instructors: () => Promise.resolve(new Map()),
      terms: () => Promise.resolve(new Map()),
      listCourses: (q: ListQuery) => {
        filters.push(q.filter);
        return Promise.resolve({ items: [], total: 0 });
      },
    } as unknown as VisitorApi;
    const load = (search: string) =>
      loadExplore(
        api,
        exploreQueryFromUrl(
          "course",
          new URLSearchParams(search),
          new Map(
            ["0000000001", "0000000002"].map((id) => [id, instructor(id, 1)]),
          ),
        ),
      );
    await load("instructors=1&instructors=2");
    await load("subjects=266&instructors=1");
    expect(filters).toEqual([
      '(instructors:"instructors/0000000001" OR instructors:"instructors/0000000002")',
      'subjects:"subjects/266" AND instructors:"instructors/0000000001"',
    ]);
  });
});
