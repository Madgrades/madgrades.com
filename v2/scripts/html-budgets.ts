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
  {
    name: "course PSYCH 202",
    path: "/courses/e93114a0-6e8a-35fa-9153-a4cd091e9943",
    budgetKb: 79.4,
  },
  // Redirects to the search page with no query.
  { name: "explore courses", path: "/explore/courses", budgetKb: 34.3 },
  { name: "search", path: "/search?query=psych", budgetKb: 30.1 },
  { name: "about", path: "/about", budgetKb: 25.5 },
  { name: "subject COMP SCI", path: "/subjects/266", budgetKb: 54.8 },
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
];
