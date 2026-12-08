// Times server renders of every page type at worst-case inputs, each a
// cache miss, and fails on the budget in scripts/perf-budget.ts. It starts
// api-v2 (the published image, serving the latest course-db release) in
// Docker and the production build (`npm run build` first), then renders
// each page in a fresh server process so the site's response cache is
// empty. Releases are kept in PERF_DATA_DIR (default
// ~/.cache/madgrades-perf) between runs. docs/PERFORMANCE.md explains it.
import { spawn, type ChildProcess, execFileSync } from "node:child_process";
import {
  appendFileSync,
  mkdirSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  ciBudget,
  knownExceptions,
  pages,
  runs,
  vpsSlowdown,
  type PagePick,
  typicalCheck,
  type TimedPage,
} from "./perf-budget.ts";

const image = process.env.PERF_API_IMAGE ?? "ghcr.io/madgrades/api-v2:latest";
const dataDir =
  process.env.PERF_DATA_DIR ?? join(homedir(), ".cache", "madgrades-perf");
/** How long the API may take to download a release on a first run. */
const apiReadyTimeoutMs = 15 * 60_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => {
        if (address === null || typeof address === "string") {
          reject(new Error("no port"));
        } else {
          resolve(address.port);
        }
      });
    });
  });
}

/**
 * Pulls `image`, or uses the local one when it has no registry to come from,
 * such as an API branch built with `docker build -t madgrades-api-v2:branch`.
 */
function pullUnlessLocal(image: string): void {
  try {
    docker(["pull", "--quiet", image]);
  } catch (error) {
    try {
      docker(["image", "inspect", image]);
    } catch {
      throw error;
    }
  }
}

function docker(args: string[]): string {
  return execFileSync("docker", args, { encoding: "utf8" }).trim();
}

/** api-v2 in a container, with its own api.sqlite and a site key for `origin`. */
/**
 * Empties the release cache unless it holds course-db's latest release, so
 * the API, which downloads the latest when it has none, serves that one.
 */
async function keepOnlyLatestRelease(courseData: string): Promise<void> {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(
    "https://api.github.com/repos/Madgrades/madgrades-course-db/releases/latest",
    token === undefined
      ? {}
      : { headers: { authorization: `Bearer ${token}` } },
  );
  if (!response.ok) {
    throw new Error(`course-db's latest release: ${String(response.status)}`);
  }
  const { tag_name: tag } = (await response.json()) as { tag_name: string };
  const releases = join(courseData, "course-db");
  if (!existsSync(join(releases, `${tag}.sqlite`))) {
    rmSync(releases, { recursive: true, force: true });
  }
}

function startApi(origin: string): {
  url: string;
  siteKey: string;
  stop: () => void;
} {
  const courseData = join(dataDir, "course-data");
  mkdirSync(courseData, { recursive: true });
  const state = mkdtempSync(join(tmpdir(), "madgrades-perf-api-"));
  writeFileSync(
    join(state, "config.textproto"),
    [
      'listen_address: "0.0.0.0:8080"',
      'base_uri: "http://localhost"',
      'api_db_path: "/state/api.sqlite"',
      // The site forwards each visitor's address, so each timed request is
      // its own visitor to the rate limiter.
      "trusted_proxy: true",
      'course_data { dir: "/course-data" }',
    ].join("\n"),
  );
  const user = `${String(process.getuid?.() ?? 1000)}:${String(process.getgid?.() ?? 1000)}`;
  const mounts = [
    "--user",
    user,
    "-v",
    `${state}:/state`,
    "-v",
    `${courseData}:/course-data`,
    "-e",
    "MADGRADES_CONFIG=/state/config.textproto",
  ];
  pullUnlessLocal(image);
  const siteKey = docker([
    "run",
    "--rm",
    ...mounts,
    image,
    "site-key",
    "create",
    "--origin",
    origin,
  ]);
  // A deep page reads a list up to its offset, more calls than one
  // visitor's burst today (Madgrades/api.madgrades.com#183); unlimited here
  // so those pages are timed rather than refused.
  const db = new DatabaseSync(join(state, "api.sqlite"));
  db.exec(
    "UPDATE accounts SET rate_burst = 1000000, rate_per_second = 1000000 WHERE kind = 'site'",
  );
  db.close();
  const container = docker([
    "run",
    "-d",
    "--rm",
    "-p",
    "127.0.0.1::8080",
    ...mounts,
    image,
  ]);
  const stop = () => {
    execFileSync("docker", ["rm", "-f", container], { stdio: "ignore" });
    rmSync(state, { recursive: true, force: true });
  };
  try {
    const port = /:(\d+)$/.exec(
      docker(["port", container, "8080/tcp"]).split("\n")[0] ?? "",
    )?.[1];
    if (port === undefined) {
      throw new Error("api-v2's port is not published");
    }
    return { url: `http://127.0.0.1:${port}`, siteKey, stop };
  } catch (error) {
    stop();
    throw error;
  }
}

interface Site {
  readonly base: string;
  readonly stop: () => Promise<void>;
}

/** A fresh process of the production build, so its response cache is empty. */
async function startSite(
  env: Record<string, string>,
  port: number,
): Promise<Site> {
  const child: ChildProcess = spawn(
    process.execPath,
    ["dist/server/start.mjs"],
    {
      env: { ...process.env, ...env, HOST: "127.0.0.1", PORT: String(port) },
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
  const exited = new Promise<void>((resolve) =>
    child.once("exit", () => {
      resolve();
    }),
  );
  const base = `http://127.0.0.1:${String(port)}`;
  const stop = async () => {
    child.kill();
    await exited;
  };
  // A static file, so readiness doesn't touch the API or any cache.
  for (let tries = 0; tries < 200; tries++) {
    try {
      if ((await fetch(`${base}/favicon.ico`)).ok) {
        return { base, stop };
      }
    } catch {
      // Not listening yet.
    }
    if (child.exitCode !== null) {
      throw new Error("the site exited at start");
    }
    await sleep(25);
  }
  await stop();
  throw new Error("the site did not start");
}

let visitor = 0;

/** Renders a page as a new visitor; returns the milliseconds to the last byte. */
async function render(
  base: string,
  path: string,
): Promise<{ ms: number; html: string }> {
  visitor++;
  const started = performance.now();
  const response = await fetch(`${base}${path}`, {
    headers: {
      "x-forwarded-for": `10.${String((visitor >> 16) & 255)}.${String((visitor >> 8) & 255)}.${String(visitor & 255)}`,
    },
    redirect: "manual",
  });
  const html = await response.text();
  const ms = performance.now() - started;
  if (response.status !== 200) {
    throw new Error(`${path} returned ${String(response.status)}`);
  }
  return { ms, html };
}

/** The page a pick means, from page 1's pagination links. */
function pickPage(html: string, pick: PagePick): number {
  const numbers = [...html.matchAll(/[?&;]page=(\d+)/g)].map((m) =>
    Number(m[1]),
  );
  const last = Math.max(1, ...numbers);
  return pick === "last" ? last : Math.max(1, Math.ceil(last / 2));
}

function withPage(path: string, page: number): string {
  return `${path}${path.includes("?") ? "&" : "?"}page=${String(page)}`;
}

const median = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] ?? 0)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
};

interface Timing {
  readonly page: TimedPage;
  readonly path: string;
  readonly samples: number[];
}

const unknownExceptions = Object.keys(knownExceptions).filter(
  (name) => name !== typicalCheck && !pages.some((p) => p.name === name),
);
if (unknownExceptions.length > 0) {
  throw new Error(
    `Exceptions for pages that are not timed: ${unknownExceptions.join(", ")}`,
  );
}

const sitePort = await freePort();
const origin = `http://127.0.0.1:${String(sitePort)}`;
await keepOnlyLatestRelease(join(dataDir, "course-data"));
const api = startApi(origin);
const siteEnv = {
  API_URL: api.url,
  SITE_KEY: api.siteKey,
  SITE_ORIGIN: origin,
  TRUSTED_PROXY: "true",
};
const timings: Timing[] = [];
try {
  // One pass in one process: waits for the API (which downloads a release
  // on a first run), finds the paths of picked pages, and warms the API's
  // database cache, as production's is warm.
  const warm = await startSite(siteEnv, sitePort);
  try {
    const deadline = Date.now() + apiReadyTimeoutMs;
    for (;;) {
      try {
        await render(warm.base, "/about");
        break;
      } catch (error) {
        if (Date.now() > deadline) {
          throw error;
        }
        await sleep(2_000);
      }
    }
    for (const page of pages) {
      const path =
        page.pick === undefined
          ? page.path
          : withPage(
              page.path,
              pickPage((await render(warm.base, page.path)).html, page.pick),
            );
      await render(warm.base, path);
      timings.push({ page, path, samples: [] });
    }
  } finally {
    await warm.stop();
  }

  for (let run = 0; run < runs; run++) {
    for (const timing of timings) {
      const site = await startSite(siteEnv, sitePort);
      try {
        if (timing.page.coldProcess !== true) {
          await render(site.base, "/about");
        }
        timing.samples.push((await render(site.base, timing.path)).ms);
      } finally {
        await site.stop();
      }
    }
    console.log(`run ${String(run + 1)} of ${String(runs)} done`);
  }
} finally {
  api.stop();
}

const ms = (value: number) => value.toFixed(1);
const failures: string[] = [];
const fixed: string[] = [];
/** Judges a check's median against its budget, or its known exception. */
function judge(name: string, mid: number, budgetMs: number): string {
  const exception = knownExceptions[name];
  if (exception === undefined) {
    if (mid <= budgetMs) {
      return "ok";
    }
    failures.push(`${name}: ${ms(mid)} ms, budget ${ms(budgetMs)} ms`);
    return "OVER";
  }
  if (mid > exception.ceilingMs) {
    failures.push(
      `${name}: ${ms(mid)} ms, over its known exception's ceiling of ${ms(exception.ceilingMs)} ms (${exception.issue})`,
    );
    return "OVER CEILING";
  }
  if (mid <= budgetMs) {
    fixed.push(`${name} (${exception.issue})`);
    return "fixed";
  }
  return `known, ${exception.issue}`;
}
const rows = timings.map(({ page, path, samples }) => {
  const mid = median(samples);
  return {
    name: page.name,
    path,
    median: mid,
    worst: Math.max(...samples),
    verdict: judge(page.name, mid, ciBudget.worstMs),
  };
});
// Known exceptions are left out, so they neither hide nor add to it.
const typical = median(
  rows
    .filter((r) => knownExceptions[r.name] === undefined)
    .map((r) => r.median),
);
const typicalVerdict = judge(typicalCheck, typical, ciBudget.typicalMs);

const table = [
  `Server renders, ${String(runs)} runs each, cache miss. Budget: ${ms(ciBudget.worstMs)} ms a page, ${ms(ciBudget.typicalMs)} ms typical (the VPS budget / ${String(vpsSlowdown)}).`,
  "",
  "| Page | Median ms | Worst ms | Verdict | Path |",
  "| --- | ---: | ---: | --- | --- |",
  ...rows.map(
    (r) =>
      `| ${r.name} | ${ms(r.median)} | ${ms(r.worst)} | ${r.verdict} | \`${r.path}\` |`,
  ),
  "",
  `Typical page (median of the other pages' medians): ${ms(typical)} ms, ${typicalVerdict}.`,
].join("\n");
console.log(`\n${table}\n`);
if (process.env.GITHUB_STEP_SUMMARY !== undefined) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${table}\n`);
}
for (const line of fixed) {
  console.log(
    `::notice::Under budget this run; remove its known exception in scripts/perf-budget.ts once it passes steadily: ${line}`,
  );
}
if (failures.length > 0) {
  console.error(`Over budget:\n${failures.map((f) => `- ${f}`).join("\n")}`);
  process.exitCode = 1;
}
