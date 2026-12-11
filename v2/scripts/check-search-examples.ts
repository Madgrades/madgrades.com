// Checks the home search box's examples against a live site: each one's
// top search result must be the course the example names, with grades in
// the last two years. It asks the site's suggestion route, the same search
// the box runs, and reads the course page for the last graded term. Never
// run in CI: it calls a live site. See search-examples.ts for how to use it.
//
// Usage: npm run check-examples [-- <site origin>]
import { searchExampleCourses } from "../src/features/home/home-hero/search-examples.ts";
import { checkHeaders } from "./check-identity.ts";

const site = process.argv[2] ?? "https://beta.madgrades.com";
const recentYear = new Date().getFullYear() - 2;
// An extra parameter the site ignores makes each URL new to an edge cache,
// whose copies can be from before the last deploy.
const fresh = String(Date.now());

interface Found {
  readonly id: string;
  readonly number: string;
  readonly title: string;
}

async function get(path: string): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(new URL(path, site), {
      headers: checkHeaders(),
    });
    if (response.ok || attempt === 4) {
      return response;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
  }
}

/** The last term with grades, as the course page's range shows it. */
async function lastGraded(id: string): Promise<string | undefined> {
  const page = await (await get(`/courses/${id}?fresh=${fresh}`)).text();
  // Astro adds a scope class: class="range astro-...".
  const range = /class="range[" ][^>]*>([^<]+)</.exec(page)?.[1];
  return range?.split(" to ").at(-1)?.trim();
}

let failed = 0;
for (const example of searchExampleCourses) {
  const response = await get(
    `/suggest/courses?${new URLSearchParams({ query: example.query, fresh }).toString()}`,
  );
  const top = response.ok ? ((await response.json()) as Found[])[0] : undefined;
  let problem: string | undefined;
  let last: string | undefined;
  if (top === undefined) {
    problem = response.ok
      ? "finds nothing"
      : `search failed with status ${String(response.status)}`;
  } else if (top.number !== example.number || top.title !== example.title) {
    problem = `finds ${top.number} "${top.title}"`;
  } else {
    last = await lastGraded(top.id);
    const year = Number(/\d{4}$/.exec(last ?? "")?.[0]);
    if (!(year >= recentYear)) {
      problem = `last graded ${last ?? "never"}`;
    }
  }
  if (problem === undefined) {
    console.log(
      `ok    ${example.query} -> ${example.number} ${example.title} (${last ?? ""})`,
    );
  } else {
    failed++;
    console.log(`FAIL  ${example.query}: ${problem}`);
  }
}
console.log(
  `${String(searchExampleCourses.length - failed)} of ${String(searchExampleCourses.length)} examples ok against ${site}`,
);
process.exitCode = failed === 0 ? 0 : 1;
