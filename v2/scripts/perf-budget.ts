// The server render budget that `npm run perf` enforces, and the pages it
// times. All of its numbers live here; docs/PERFORMANCE.md says where they
// come from.

/** The budget for an uncached page load on the production VPS. */
export const vpsBudget = {
  /** The median of all pages' medians. */
  typicalMs: 50,
  /** Every page. */
  worstMs: 250,
} as const;

/**
 * How much slower the VPS renders than the machine running this check:
 * staging took 4 to 6 times as long as the development machine for the
 * same API-bound pages on 2026-12-08 (docs/PERFORMANCE.md, "Server render
 * check").
 */
export const vpsSlowdown = 5;

/** The budget here: the VPS budget divided by how much slower the VPS is. */
export const ciBudget = {
  typicalMs: vpsBudget.typicalMs / vpsSlowdown,
  worstMs: vpsBudget.worstMs / vpsSlowdown,
} as const;

/** The name the typical-page check goes by in `knownExceptions`. */
export const typicalCheck = "typical page";

/** Timed renders of each page; a page is judged by their median. */
export const runs = 5;

/** Which page of a paged list to time, found from page 1's pagination. */
export type PagePick = "middle" | "last";

export interface TimedPage {
  /** Unique, as the report and the exceptions name it. */
  readonly name: string;
  readonly path: string;
  readonly pick?: PagePick;
  /**
   * Timed as the first request of a fresh process, with nothing cached.
   * Otherwise a request for a page that needs only the header's data
   * (terms, subjects) goes first, as almost every visit finds them cached.
   */
  readonly coldProcess?: boolean;
  /** The Labs flags to turn on, as the `mg_labs` cookie names them. */
  readonly labs?: string;
}

// Worst-case inputs from release db-2026-12-07-d145580: the most graded
// courses, the course with the most offerings and the one with the most
// instructors, and the instructors who taught them most.
const psych202 = "e93114a0-6e8a-35fa-9153-a4cd091e9943";
const chem103 = "61023628-b546-3f2d-88f9-632e971aebae";
/** "Research" 990: 966 offerings across 17 subjects. */
const research990 = "b113e085-4f45-3f26-8989-4da3d070645c";
const chem103Instructor = "0001036355";
/** The instructor who taught the most different courses. */
const busiestInstructor = "0003226297";
const compSci = "266";
const math = "600";

const explorePages: TimedPage[] = (
  ["courses", "instructors", "subjects"] as const
).flatMap((entity) =>
  (["gpa_total", "count_avg", "gpa"] as const).flatMap((sort) => {
    const path = `/explore/${entity}?sort=${sort}`;
    return [
      { name: `explore ${entity} ${sort} first`, path },
      { name: `explore ${entity} ${sort} middle`, path, pick: "middle" },
      { name: `explore ${entity} ${sort} last`, path, pick: "last" },
    ];
  }),
);

/** The directories in each sort; instructors page, so deep pages too (#782). */
const directoryPages: TimedPage[] = [
  ...(["students", "courses", "recent"] as const).map((sort) => ({
    name: `subjects by ${sort}`,
    path: `/subjects?sort=${sort}`,
  })),
  ...(["name", "courses", "recent"] as const).flatMap((sort) => {
    const path = `/instructors?sort=${sort}`;
    return [
      { name: `instructors by ${sort} first`, path },
      { name: `instructors by ${sort} last`, path, pick: "last" as const },
    ];
  }),
  { name: "instructors by letter first", path: "/instructors?letter=J" },
  {
    name: "instructors by letter last",
    path: "/instructors?letter=M",
    pick: "last",
  },
];

/**
 * Pages and parts still in Labs. The largest major and the requisites pages
 * with the most courses are not timed yet: on 2026-12-24 they took about 1.5
 * and 2 times as long as PSYCH 202, over the budget. Add them here once they
 * are faster, and before their labs launch (docs/FEATURE-FLAGS.md).
 */
const labsPages: TimedPage[] = [
  { name: "majors", path: "/majors", labs: "majors" },
  {
    name: "major Computer Sciences, BS",
    path: "/majors/computer-sciences-bs",
    labs: "majors",
  },
  {
    name: "course PSYCH 202, every lab",
    path: `/courses/${psych202}`,
    labs: "catalog-tags_majors_prerequisites_where-to-start",
  },
  {
    name: "tag list Natural Science",
    path: "/search?designation=breadth%2Fnatural-science",
    labs: "catalog-tags",
  },
];

export const pages: readonly TimedPage[] = [
  { name: "home, cold process", path: "/", coldProcess: true },
  { name: "home", path: "/" },
  { name: "about", path: "/about" },
  { name: "search words", path: "/search?query=intro" },
  {
    name: "search words, subject",
    path: `/search?query=intro&subjects[]=${compSci}`,
  },
  {
    name: "search words, instructor",
    path: `/search?query=chemistry&instructors[]=${chem103Instructor}`,
  },
  { name: "search words, typo", path: "/search?query=theatrre+100" },
  { name: "search number sort, no words", path: "/search?sort=number" },
  {
    name: "search words, last page",
    path: "/search?query=intro",
    pick: "last",
  },
  { name: "course PSYCH 202", path: `/courses/${psych202}` },
  { name: "course CHEM 103", path: `/courses/${chem103}` },
  { name: "course Research 990", path: `/courses/${research990}` },
  {
    name: "course CHEM 103, instructor",
    path: `/courses/${chem103}?instructorId=${chem103Instructor}`,
  },
  {
    name: "course PSYCH 202, term",
    path: `/courses/${psych202}?termCode=1254`,
  },
  {
    name: "course CHEM 103, instructor and term",
    path: `/courses/${chem103}?instructorId=${chem103Instructor}&termCode=1254`,
  },
  {
    name: "course comparison",
    path: `/courses/${psych202}?compareWith=${chem103}`,
  },
  {
    name: "course comparison, Research 990",
    path: `/courses/${research990}?compareWith=${chem103}`,
  },
  ...explorePages,
  ...directoryPages,
  {
    name: "explore courses, no minimums, last",
    path: "/explore/courses?min_gpa_total=0&min_count_avg=0",
    pick: "last",
  },
  {
    name: "explore instructors, no minimums, last",
    path: "/explore/instructors?min_gpa_total=0&min_count_avg=0",
    pick: "last",
  },
  {
    name: "explore courses, subject",
    path: `/explore/courses?subjects[]=${compSci}`,
  },
  {
    name: "explore courses, two subjects",
    path: `/explore/courses?subjects[]=${compSci}&subjects[]=${math}`,
  },
  {
    name: "explore instructors, subject",
    path: `/explore/instructors?subjects[]=${compSci}`,
  },
  {
    name: "explore courses, instructor",
    path: `/explore/courses?instructors[]=${busiestInstructor}`,
  },
  ...labsPages,
];

export interface KnownException {
  /** The issue whose fix brings the page under budget. */
  readonly issue: string;
  /** Its median may not pass this until then, so it can't get worse. */
  readonly ceilingMs: number;
}

/** Statements per call and filters. */
const audit182 = "Madgrades/api.madgrades.com#182";

/**
 * Pages over the budget on 2026-12-08, or within 20% of it, with the issue
 * fixing each and a ceiling of about 1.5 times the slowest median measured
 * then. Borderline pages are listed so timing noise does not fail CI.
 * Entries are only ever removed: the check says when one passes, and a
 * new slow page is fixed rather than added here.
 */
export const knownExceptions: Readonly<Record<string, KnownException>> = {
  "course CHEM 103": { issue: audit182, ceilingMs: 70 },
  "course Research 990": { issue: audit182, ceilingMs: 125 },
  "course CHEM 103, instructor": { issue: audit182, ceilingMs: 70 },
  "course CHEM 103, instructor and term": { issue: audit182, ceilingMs: 90 },
  "course comparison": { issue: audit182, ceilingMs: 90 },
  "course comparison, Research 990": { issue: audit182, ceilingMs: 145 },
  [typicalCheck]: { issue: audit182, ceilingMs: 25 },
};
