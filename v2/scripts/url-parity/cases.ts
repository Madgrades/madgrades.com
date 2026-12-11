// The URLs v1 visitors and search engines know, and what v2 must answer for
// each. Paths come from v1's routes (v1/src/Routes.jsx) and the query
// strings its pages wrote with the qs library; IDs come from a course-db
// release, sampled with a seed so every run checks the same URLs.

/** A v1 course UUID (current or replaced) and the course it is now. */
export interface CourseRef {
  readonly uuid: string;
  /** The current course's short code, from course-db for this UUID. */
  readonly code: string;
  readonly legacy: boolean;
  /** An instructor and term with grades, as v1's course filters chose. */
  readonly teaching:
    { readonly instructorId: string; readonly termCode: number } | undefined;
}

/** An instructor as v1's explore filters named them: the employee ID without leading zeros. */
export interface InstructorRef {
  readonly id: string;
  readonly name: string;
}

/** A registrar subject code, such as `266`, and its display name. */
export interface SubjectRef {
  readonly code: string;
  readonly name: string;
}

export interface Catalog {
  readonly courses: readonly CourseRef[];
  readonly instructors: readonly InstructorRef[];
  readonly subjects: readonly SubjectRef[];
}

/** Where a redirect must land. */
export type Target =
  | { readonly kind: "course"; readonly code: string }
  | { readonly kind: "path"; readonly path: string };

/** What v2 must answer for a v1 URL. */
export type Expectation =
  | {
      readonly kind: "page";
      /** Text the page must show, such as the name of a filter it kept. */
      readonly mentions: readonly string[];
    }
  | {
      readonly kind: "redirect";
      readonly to: Target;
      /** Parameters the Location must carry, each as a set of values. */
      readonly params: Readonly<Record<string, readonly string[]>>;
      readonly mentions: readonly string[];
    };

export type Category =
  | "pages"
  | "static files"
  | "courses (current UUID)"
  | "courses (replaced UUID)"
  | "course parameters"
  | "course comparison"
  | "search"
  | "explore"
  | "instructor filters"
  | "subject filters";

export interface ParityCase {
  readonly category: Category;
  readonly path: string;
  readonly expect: Expectation;
}

/** v1 paths v2 need not serve. Checked and reported, never counted. */
export const knownExceptions: readonly {
  readonly path: string;
  readonly reason: string;
}[] = [
  {
    path: "/toggle_dev",
    reason: "v1's switch for its development API; never linked for visitors.",
  },
];

/** v1 parameters v2 drops on purpose. Not required on the redirect. */
export const droppedParams: readonly {
  readonly where: string;
  readonly params: readonly string[];
  readonly reason: string;
}[] = [
  {
    where: "/explore/*",
    params: ["sort", "order", "minCountAvg", "minGpaTotal"],
    reason:
      "v2 has no GPA leaderboard; explore sends visitors to search and the directories (explore-redirect.ts).",
  },
  {
    where: "/explore/subject",
    params: ["page"],
    reason: "/subjects lists every subject on one page.",
  },
];

export function isException(path: string): boolean {
  const pathname = path.split("?")[0];
  return knownExceptions.some((exception) => exception.path === pathname);
}

/** Mulberry32: a small seeded generator, so a seed always picks the same IDs. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `count` items of `items` in a seeded order, without repeats. */
export function sample<T>(
  items: readonly T[],
  count: number,
  random: () => number,
): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (picked.length < count && pool.length > 0) {
    const index = Math.floor(random() * pool.length);
    const [item] = pool.splice(index, 1);
    if (item !== undefined) {
      picked.push(item);
    }
  }
  return picked;
}

type QueryValue = string | number | readonly string[] | undefined;

/**
 * A query string as v1's qs.stringify wrote it: arrays as `name[0]=v`, with
 * the brackets percent-encoded unless `encodeKeys` is false (v1's sort menu
 * used `encode: false`).
 */
export function v1Query(
  entries: Readonly<Record<string, QueryValue>>,
  encodeKeys = true,
): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(entries)) {
    if (value === undefined) {
      continue;
    }
    if (typeof value === "object") {
      value.forEach((item, index) => {
        const name = `${key}[${String(index)}]`;
        parts.push(
          `${encodeKeys ? encodeURIComponent(name) : name}=${encodeURIComponent(item)}`,
        );
      });
    } else {
      parts.push(`${key}=${encodeURIComponent(String(value))}`);
    }
  }
  return parts.length === 0 ? "" : `?${parts.join("&")}`;
}

const page = (mentions: readonly string[] = []): Expectation => ({
  kind: "page",
  mentions,
});

function redirect(
  to: Target,
  params: Readonly<Record<string, readonly string[]>> = {},
  mentions: readonly string[] = [],
): Expectation {
  return { kind: "redirect", to, params, mentions };
}

function fixedCases(): ParityCase[] {
  return [
    { category: "pages", path: "/", expect: page() },
    { category: "pages", path: "/about", expect: page() },
    { category: "pages", path: "/search", expect: page() },
    { category: "pages", path: "/toggle_dev", expect: page() },
    { category: "static files", path: "/favicon.ico", expect: page() },
    { category: "static files", path: "/manifest.json", expect: page() },
    { category: "static files", path: "/ads.txt", expect: page() },
  ];
}

/** Searches as v1's search box, sort menu and paging wrote them. */
function searchCases(): ParityCase[] {
  const queries = [
    "intro",
    "psych 202",
    "comp sci 577",
    "calculus",
    "organic chemistry",
    "zzzz",
  ];
  const sorts = [
    undefined,
    "number",
    "relevance",
    "trending_all",
    "trending_recent",
    "trending_gpa_recent",
    "trending_gpa",
  ];
  const cases: ParityCase[] = [];
  queries.forEach((query, i) => {
    const sort = sorts[i % sorts.length];
    cases.push({
      category: "search",
      path: `/search${v1Query({ query })}`,
      expect: page(),
    });
    cases.push({
      category: "search",
      path: `/search${v1Query({ query, page: 2 })}`,
      expect: page(),
    });
    cases.push({
      category: "search",
      path: `/search${v1Query({ query, page: 1, sort, order: i % 2 === 0 ? "asc" : "desc" }, false)}`,
      expect: page(),
    });
  });
  sorts.forEach((sort) => {
    cases.push({
      category: "search",
      path: `/search${v1Query({ sort, order: "desc" })}`,
      expect: page(),
    });
  });
  cases.push({
    category: "search",
    path: `/search${v1Query({ page: 3 })}`,
    expect: page(),
  });
  return cases;
}

/** v1's explore page: entity in the path, qs-written filters and paging. */
function exploreCases(catalog: Catalog, random: () => number): ParityCase[] {
  const cases: ParityCase[] = [];
  const [subject, otherSubject] = sample(catalog.subjects, 2, random);
  const [instructor] = sample(catalog.instructors, 1, random);
  const leaderboard = {
    minCountAvg: 25,
    minGpaTotal: 1500,
    sort: "gpa",
    order: "desc",
  };
  for (const entity of ["", "/course", "/courses"]) {
    cases.push({
      category: "explore",
      path: `/explore${entity}`,
      expect: redirect({ kind: "path", path: "/search" }),
    });
    cases.push({
      category: "explore",
      path: `/explore${entity}${v1Query({ page: 3, ...leaderboard })}`,
      expect: redirect({ kind: "path", path: "/search" }, { page: ["3"] }),
    });
  }
  for (const entity of ["/instructor", "/instructors"]) {
    cases.push({
      category: "explore",
      path: `/explore${entity}`,
      expect: redirect({ kind: "path", path: "/instructors" }),
    });
    cases.push({
      category: "explore",
      path: `/explore${entity}${v1Query({ page: 2, minCountAvg: 25, minGpaTotal: 500, sort: "count_avg", order: "asc" })}`,
      expect: redirect({ kind: "path", path: "/instructors" }, { page: ["2"] }),
    });
  }
  for (const entity of ["/subject", "/subjects"]) {
    cases.push({
      category: "explore",
      path: `/explore${entity}`,
      expect: redirect({ kind: "path", path: "/subjects" }),
    });
    cases.push({
      category: "explore",
      path: `/explore${entity}${v1Query({ page: 2, minCountAvg: 1, minGpaTotal: 500, sort: "gpa_total", order: "desc" })}`,
      expect: redirect({ kind: "path", path: "/subjects" }),
    });
  }
  if (
    subject !== undefined &&
    otherSubject !== undefined &&
    instructor !== undefined
  ) {
    cases.push({
      category: "explore",
      path: `/explore/course${v1Query({ page: 2, subjects: [subject.code, otherSubject.code], instructors: [instructor.id], sort: "gpa", order: "desc" })}`,
      expect: redirect(
        { kind: "path", path: "/search" },
        {
          page: ["2"],
          subjects: [subject.code, otherSubject.code],
          instructors: [instructor.id],
        },
        [subject.name, otherSubject.name, instructor.name],
      ),
    });
    cases.push({
      category: "explore",
      path: `/explore/instructor${v1Query({ page: 1, subjects: [subject.code], instructors: [instructor.id] })}`,
      expect: redirect(
        { kind: "path", path: "/instructors" },
        { subjects: [subject.code], instructors: [instructor.id] },
      ),
    });
  }
  return cases;
}

function instructorCases(instructors: readonly InstructorRef[]): ParityCase[] {
  return instructors.flatMap((instructor, i): ParityCase[] => {
    const cases: ParityCase[] = [
      // The link on each explore row: /search?instructors[0]=<id>.
      {
        category: "instructor filters",
        path: `/search${v1Query({ instructors: [instructor.id] })}`,
        expect: page([instructor.name]),
      },
    ];
    if (i % 2 === 0) {
      cases.push({
        category: "instructor filters",
        path: `/explore/course${v1Query({ page: 1, minCountAvg: undefined, instructors: [instructor.id] })}`,
        expect: redirect(
          { kind: "path", path: "/search" },
          { instructors: [instructor.id] },
          [instructor.name],
        ),
      });
    }
    return cases;
  });
}

function subjectCases(subjects: readonly SubjectRef[]): ParityCase[] {
  return subjects.flatMap((subject, i): ParityCase[] => {
    const cases: ParityCase[] = [
      // The link on each explore row: /search?subjects[0]=<code>.
      {
        category: "subject filters",
        path: `/search${v1Query({ subjects: [subject.code] })}`,
        expect: page([subject.name]),
      },
      {
        category: "subject filters",
        path: `/explore/course${v1Query({ page: 1, minCountAvg: 25, minGpaTotal: 1500, subjects: [subject.code] })}`,
        expect: redirect(
          { kind: "path", path: "/search" },
          { subjects: [subject.code] },
          [subject.name],
        ),
      },
    ];
    if (i % 3 === 0) {
      cases.push({
        category: "subject filters",
        path: `/explore/instructor${v1Query({ page: 1, subjects: [subject.code] })}`,
        expect: redirect(
          { kind: "path", path: "/instructors" },
          { subjects: [subject.code] },
        ),
      });
      cases.push({
        category: "subject filters",
        path: `/search${v1Query({ query: "intro", page: 1, subjects: [subject.code] })}`,
        expect: page([subject.name]),
      });
    }
    return cases;
  });
}

function courseCases(courses: readonly CourseRef[]): ParityCase[] {
  const toCourse = (course: CourseRef): Target => ({
    kind: "course",
    code: course.code,
  });
  return courses.flatMap((course, i): ParityCase[] => {
    const cases: ParityCase[] = [
      {
        category: course.legacy
          ? "courses (replaced UUID)"
          : "courses (current UUID)",
        path: `/courses/${course.uuid}`,
        expect: redirect(toCourse(course)),
      },
    ];
    const { teaching } = course;
    if (teaching !== undefined && i % 4 === 0) {
      const instructorId = String(Number(teaching.instructorId));
      const termCode = String(teaching.termCode);
      cases.push(
        {
          category: "course parameters",
          path: `/courses/${course.uuid}${v1Query({ instructorId, termCode })}`,
          expect: redirect(toCourse(course), {
            instructorId: [instructorId],
            termCode: [termCode],
          }),
        },
        {
          category: "course parameters",
          path: `/courses/${course.uuid}${v1Query({ instructorId: "0", termCode })}`,
          expect: redirect(toCourse(course), { termCode: [termCode] }),
        },
      );
    }
    const other = courses[(i + 1) % courses.length];
    if (other !== undefined && other !== course && i % 8 === 0) {
      cases.push(
        {
          category: "course comparison",
          path: `/courses/${course.uuid}${v1Query({ compareWith: other.uuid })}`,
          expect: redirect(toCourse(course), { compareWith: [other.code] }),
        },
        {
          // v1's compare button, then picking a course in search.
          category: "course comparison",
          path: `/search${v1Query({ compareWith: course.uuid })}`,
          expect: page(),
        },
        {
          category: "course comparison",
          path: `/search${v1Query({ compareWith: course.uuid, replacing: "2" })}`,
          expect: page(),
        },
      );
      if (teaching !== undefined) {
        const instructorId = String(Number(teaching.instructorId));
        const termCode = String(teaching.termCode);
        cases.push({
          category: "course comparison",
          path: `/courses/${other.uuid}${v1Query({ course2InstructorId: instructorId, course2TermCode: termCode, compareWith: course.uuid })}`,
          expect: redirect(toCourse(other), {
            compareWith: [course.code],
            course2InstructorId: [instructorId],
            course2TermCode: [termCode],
          }),
        });
      }
    }
    return cases;
  });
}

/** Every URL to check, in a fixed order for a given catalog and seed. */
export function buildCases(catalog: Catalog, seed: number): ParityCase[] {
  const random = seededRandom(seed);
  return [
    ...fixedCases(),
    ...searchCases(),
    ...exploreCases(catalog, random),
    ...instructorCases(catalog.instructors),
    ...subjectCases(catalog.subjects),
    ...courseCases(catalog.courses),
  ];
}
