// Checks that every URL v1 visitors and search engines know resolves on a
// v2 site to the equivalent page: v1's routes and query strings, and a
// seeded sample of real course UUIDs (current and replaced), instructors
// and subjects from a course-db release. Read-only GETs, one at a time, at
// most about three a second. The v1-to-v2 ramp is gated on it passing
// (docs/DEPLOYMENT.md, "URL parity check"). Never run in CI: it calls a
// live site.
//
// Usage: npm run url-parity -- --base https://beta.madgrades.com
//   [--course-db <course-db.sqlite>] [--seed <n>]
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "node:util";
import { stagingCookieHeader } from "./check-identity.ts";
import {
  buildCases,
  droppedParams,
  sample,
  seededRandom,
  type Catalog,
  type CourseRef,
} from "./url-parity/cases.ts";
import {
  judgeFinal,
  judgeFirst,
  summarize,
  type Outcome,
  type Reply,
  type Verdict,
} from "./url-parity/judge.ts";

const downloadHint =
  "Get it with: gh release download -R Madgrades/madgrades-course-db -p course-db.sqlite.gz -D /tmp && gunzip /tmp/course-db.sqlite.gz";

const { values } = parseArgs({
  options: {
    base: { type: "string" },
    "course-db": { type: "string", default: "/tmp/course-db.sqlite" },
    seed: { type: "string", default: "633" },
  },
});
if (values.base === undefined) {
  console.error(
    "usage: npm run url-parity -- --base <site origin> [--course-db <file>] [--seed <n>]",
  );
  process.exit(2);
}
const base = new URL(values.base);
const courseDbPath = values["course-db"];
const seed = Number(values.seed);
if (!existsSync(courseDbPath)) {
  console.error(
    `No course-db release database at ${courseDbPath}. ${downloadHint}`,
  );
  process.exit(2);
}

/** Reads the catalog: every candidate in a fixed order, then a seeded sample of each. */
function loadCatalog(path: string): Catalog {
  const db = new DatabaseSync(path, { readOnly: true });
  const random = seededRandom(seed);
  const rows = <T>(sql: string): T[] => db.prepare(sql).all() as T[];
  const current = rows<{ id: string; code: string }>(
    "SELECT course_id AS id, code FROM courses ORDER BY course_id",
  );
  // course-db maps each replaced UUID to the course it is now.
  const replaced = rows<{ id: string; code: string }>(
    `SELECT l.legacy_id AS id, c.code FROM legacy_ids l JOIN courses c ON c.course_id = l.id
     WHERE l.kind = 'course' ORDER BY l.legacy_id`,
  );
  const teaching = db.prepare(
    `SELECT instructor_id AS instructorId, term_code AS termCode FROM mv_course_instructor_terms
     WHERE course_id = ? ORDER BY term_code DESC, instructor_id LIMIT 1`,
  );
  const currentId = db.prepare("SELECT id FROM legacy_ids WHERE legacy_id = ?");
  const withTeaching = (
    uuid: string,
    code: string,
    legacy: boolean,
  ): CourseRef => {
    const courseId = legacy
      ? (currentId.get(uuid) as { id: string } | undefined)?.id
      : uuid;
    const row =
      courseId === undefined
        ? undefined
        : (teaching.get(courseId) as
            { instructorId: string; termCode: number } | undefined);
    return {
      uuid,
      code,
      legacy,
      teaching:
        row === undefined
          ? undefined
          : { instructorId: row.instructorId, termCode: row.termCode },
    };
  };
  const courses = [
    ...sample(current, 120, random).map((row) =>
      withTeaching(row.id, row.code, false),
    ),
    ...sample(replaced, 80, random).map((row) =>
      withTeaching(row.id, row.code, true),
    ),
  ];
  // v1 named instructors by employee ID without the leading zeros.
  const instructors = sample(
    rows<{ id: string; name: string }>(
      `SELECT i.instructor_id AS id, i.name FROM instructors i JOIN mv_instructor m USING (instructor_id)
       WHERE m.grade_reports > 0 ORDER BY i.instructor_id`,
    ),
    50,
    random,
  ).map((row) => ({ id: String(Number(row.id)), name: row.name }));
  const subjects = sample(
    rows<{ code: string; name: string }>(
      `SELECT s.subject_code AS code, s.display_name AS name FROM subjects s JOIN mv_subject m USING (subject_code)
       WHERE m.grade_reports > 0 ORDER BY s.subject_code`,
    ),
    30,
    random,
  );
  db.close();
  return { courses, instructors, subjects };
}

const minInterval = 300;
let lastRequest = 0;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** One GET, never following redirects, paced and retried on 429 as Retry-After asks. */
async function get(url: URL): Promise<Reply> {
  for (let attempt = 1; ; attempt++) {
    await sleep(Math.max(0, lastRequest + minInterval - Date.now()));
    lastRequest = Date.now();
    const response = await fetch(url, {
      redirect: "manual",
      // The beta serves checks with the staging cookie; without it, it
      // sends every request to madgrades.com (docs/TESTING.md).
      headers: {
        "user-agent": "madgrades-url-parity",
        cookie: stagingCookieHeader,
      },
    });
    if (response.status === 429 && attempt < 6) {
      const wait = Number(response.headers.get("retry-after") ?? "");
      await response.body?.cancel();
      await sleep((Number.isFinite(wait) && wait > 0 ? wait : 10) * 1000);
      continue;
    }
    const isHtml = (response.headers.get("content-type") ?? "").includes(
      "text/html",
    );
    const body = isHtml ? await response.text() : "";
    if (!isHtml) {
      await response.body?.cancel();
    }
    return {
      status: response.status,
      location: response.headers.get("location") ?? undefined,
      body,
    };
  }
}

async function check(parityCase: Outcome["case"]): Promise<Verdict> {
  try {
    const first = judgeFirst(
      base,
      parityCase.expect,
      await get(new URL(parityCase.path, base)),
    );
    if (first.kind !== "follow") {
      return first;
    }
    return judgeFinal(parityCase.expect, first.got, await get(first.url));
  } catch (error) {
    return {
      kind: "fail",
      got: `request failed: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

const cases = buildCases(loadCatalog(courseDbPath), seed);
console.log(
  `Checking ${String(cases.length)} URLs on ${base.origin} (seed ${String(seed)}, ${courseDbPath})`,
);
const outcomes: Outcome[] = [];
for (const [i, parityCase] of cases.entries()) {
  outcomes.push({ case: parityCase, verdict: await check(parityCase) });
  if ((i + 1) % 50 === 0) {
    console.log(`  ${String(i + 1)}/${String(cases.length)}`);
  }
}
const summary = summarize(outcomes);
console.log(summary.report);
console.log("Parameters dropped on purpose (not required):");
for (const dropped of droppedParams) {
  console.log(
    `  ${dropped.where} ${dropped.params.join(", ")}: ${dropped.reason}`,
  );
}
process.exit(summary.passed === summary.counted ? 0 : 1);
