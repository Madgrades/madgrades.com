import { gzipSync } from "node:zlib";

/**
 * Each page type's HTML, gzipped (level 9), CSS included, in KB of 1,024
 * bytes: its size on the e2e fixture (e2e/fixture/) on 2026-12-12 plus about
 * 5% (#753). CI checks them on the hermetic stack (`e2e/page-budget.spec.ts`,
 * the `budget` project); `BUDGET_SITE_URL=<site> npm run budgets` checks
 * any running build, where a release's fuller data can make a page larger.
 * Course and subject pages grow a little with each term of data. A page
 * behind a Labs flag names it in `labs`, sent as the `mg_labs` cookie.
 */
export const htmlBudgets: readonly {
  readonly name: string;
  readonly path: string;
  readonly budgetKb: number;
  readonly labs?: string;
}[] = [
  { name: "home", path: "/", budgetKb: 29.7 },
  // 86.0 KB on 2026-12-13 plus 5%, once the enrollment rank, students
  // enrolled each term and the GPA trend went on for everyone.
  {
    name: "course PSYCH 202",
    path: "/courses/e93114a0-6e8a-35fa-9153-a4cd091e9943",
    budgetKb: 90.3,
  },
  // Every subject, with its sort control and each row's courses and last
  // term (#782): 36.4 KB on 2026-12-12, which /explore/courses now
  // redirects to, plus 5%.
  { name: "subjects", path: "/subjects", budgetKb: 38.2 },
  // A page of instructors, sorted: 26.7 KB on 2026-12-12 plus 5% (#782).
  { name: "instructors", path: "/instructors", budgetKb: 28.0 },
  { name: "search", path: "/search?query=psych", budgetKb: 30.1 },
  { name: "about", path: "/about", budgetKb: 25.5 },
  // 63.7 KB on 2026-12-18 plus 5%, once students enrolled each term (its
  // table and per-term sources) went on for everyone.
  { name: "subject COMP SCI", path: "/subjects/266", budgetKb: 66.9 },
  {
    name: "instructor Marc Renault",
    path: "/instructors/vzghw",
    budgetKb: 36.2,
  },
  { name: "majors", path: "/majors", budgetKb: 27.4, labs: "majors" },
  {
    name: "major Computer Sciences, BS",
    path: "/majors/computer-sciences-bs",
    budgetKb: 29.0,
    labs: "majors",
  },
  // Pages and parts still in Labs, at their size on 2026-12-24 plus 5%, so
  // a feature is inside its budget before it launches. The fixture holds few
  // of a major's courses: with every course this one is 84.3 KB, the largest.
  {
    name: "major Elementary Education and Special Education, BSE",
    path: "/majors/elementary-education-and-special-education-bse",
    budgetKb: 39.8,
    labs: "majors",
  },
  {
    name: "course PSYCH 202, every lab",
    path: "/courses/e93114a0-6e8a-35fa-9153-a4cd091e9943",
    budgetKb: 65.5,
    labs: "catalog-tags_majors_prerequisites_where-to-start",
  },
  {
    name: "requisites COMP SCI 566",
    path: "/courses/pmlx/prerequisites",
    budgetKb: 26.7,
    labs: "prerequisites",
  },
  {
    name: "tag list Natural Science",
    path: "/search?designation=breadth%2Fnatural-science",
    budgetKb: 28.5,
    labs: "catalog-tags",
  },
];

/** The most CSS a page may carry, gzipped: docs/PERFORMANCE.md. */
export const cssBudget = 20 * 1024;

/**
 * The gzipped CSS a served page carries: its inline styles, with those only
 * a part of the page writes (`*-css.ts`), which the build's list of each
 * route's CSS leaves out, plus each stylesheet it links.
 */
export async function servedCssBytes(
  html: string,
  readFile: (href: string) => Promise<string>,
): Promise<number> {
  const gzipped = (css: string) => gzipSync(css, { level: 9 }).length;
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
    .map((match) => match[1] ?? "")
    .join("");
  const links = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)]
    .map((match) => /\bhref="([^"]+)"/.exec(match[0])?.[1])
    .filter((href) => href !== undefined);
  const files = await Promise.all(links.map(readFile));
  return files.reduce((sum, css) => sum + gzipped(css), gzipped(inline));
}
