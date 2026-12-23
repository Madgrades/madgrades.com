// Runs the Playwright suite against a hermetic stack: api-v2 (the pinned
// image below) serving the committed course-db fixture, never asking for a
// release, and the production build (`npm run build` first) with
// analytics and ads off. The browser can reach only the site. Arguments go
// to `playwright test`, so `npm run e2e:hermetic -- --project=phone course`
// works. docs/TESTING.md explains it and how to refresh the fixture.
import { spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { freePort, startApiV2, waitForCourseData } from "./api-v2.ts";

/**
 * The api-v2 the suite runs against, by digest, so a run is repeatable. Bump
 * it with the fixture when course-db's schema changes; E2E_API_IMAGE
 * overrides it, as the API's own CI does with a pull request's image.
 */
const pinnedImage =
  "ghcr.io/madgrades/api-v2@sha256:f18724ce15636ea056a180c8c1d336e93dca1da923059b2ee77a643f8911dc53";
const image = process.env.E2E_API_IMAGE ?? pinnedImage;
const fixture = join(import.meta.dirname, "..", "e2e", "fixture");

/** The fixture, gunzipped, after checking it is the committed one. */
function fixtureDatabase(): Buffer {
  const gz = readFileSync(join(fixture, "course-db.sqlite.gz"));
  const expected = readFileSync(
    join(fixture, "course-db.sqlite.gz.sha256"),
    "utf8",
  ).split(/\s/)[0];
  const actual = createHash("sha256").update(gz).digest("hex");
  if (actual !== expected) {
    throw new Error(
      `e2e/fixture/course-db.sqlite.gz has SHA-256 ${actual}, not the committed ${expected ?? "(none)"}`,
    );
  }
  return gunzipSync(gz);
}

const courseData = mkdtempSync(join(tmpdir(), "madgrades-e2e-data-"));
mkdirSync(join(courseData, "course-db"));
writeFileSync(
  join(courseData, "course-db", "fixture.sqlite"),
  fixtureDatabase(),
);

const port = await freePort();
const origin = `http://127.0.0.1:${String(port)}`;
const api = startApiV2({ image, courseData, origin, noUpdates: true });
let status = 1;
try {
  await waitForCourseData(api, 60_000);
  // No analytics property, ad client or uptime key, whatever the shell has.
  const unset = new Set([
    "GA4_ID",
    "ADSENSE_CLIENT",
    "ADSENSE_SEARCH_SLOT",
    "UPTIME_ROBOT_API_KEY",
    "MADGRADES_FLAGS_OFF",
  ]);
  const env: NodeJS.ProcessEnv = {
    ...Object.fromEntries(
      Object.entries(process.env).filter(([name]) => !unset.has(name)),
    ),
    BASE_URL: origin,
    E2E_HERMETIC: "true",
    HOST: "127.0.0.1",
    PORT: String(port),
    API_URL: api.url,
    SITE_KEY: api.siteKey,
    SITE_ORIGIN: origin,
    TRUSTED_PROXY: "false",
    ANALYTICS: "off",
    // Specs see the cache their own requests fill (in whichever worker
    // takes each request).
    CACHE_WARMUP: "false",
    // As production runs (src/site/worker-pool.ts), so the specs cover
    // requests landing on different workers.
    SITE_WORKERS: "2",
    // A flag key for this run only, which e2e/flags.spec.ts signs with.
    MADGRADES_FLAG_KEY: randomBytes(32).toString("base64url"),
  };
  const result = spawnSync(
    "npx",
    ["playwright", "test", ...process.argv.slice(2)],
    { stdio: "inherit", env },
  );
  status = result.status ?? 1;
} finally {
  api.stop();
  rmSync(courseData, { recursive: true, force: true });
}
process.exitCode = status;
