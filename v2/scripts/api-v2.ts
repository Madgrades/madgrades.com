// api-v2 in Docker for the scripts that need a real API: the server render
// check (perf.ts) and the hermetic end-to-end run (e2e.ts). Each run gets
// its own container, state folder and port, so checkouts never share one.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export function docker(args: string[]): string {
  return execFileSync("docker", args, { encoding: "utf8" }).trim();
}

/** A port nothing listens on now. */
export function freePort(): Promise<number> {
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
export function pullUnlessLocal(image: string): void {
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

export interface ApiV2 {
  /** Where the site reaches it. */
  readonly url: string;
  /** A site key bound to the origin it was started for. */
  readonly siteKey: string;
  readonly stop: () => void;
}

export interface ApiV2Options {
  readonly image: string;
  /**
   * The course data folder, mounted read-write: its `course-db/` holds
   * releases as `<tag>.sqlite`. The API serves the newest, downloading the
   * latest release when there is none, unless `noUpdates`.
   */
  readonly courseData: string;
  /** The site origin its site key is bound to. */
  readonly origin: string;
  /** Serve what `courseData` has and never ask GitHub for a release. */
  readonly noUpdates?: boolean;
}

/** api-v2 in a container, with its own api.sqlite and a site key for `origin`. */
export function startApiV2(options: ApiV2Options): ApiV2 {
  const { image, courseData, origin } = options;
  const state = mkdtempSync(join(tmpdir(), "madgrades-api-v2-"));
  writeFileSync(
    join(state, "config.textproto"),
    [
      'listen_address: "0.0.0.0:8080"',
      'base_uri: "http://localhost"',
      'api_db_path: "/state/api.sqlite"',
      // The site forwards each visitor's address.
      "trusted_proxy: true",
      `course_data { dir: "/course-data"${options.noUpdates === true ? " no_updates {}" : ""} }`,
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
  // visitor's burst today (Madgrades/api.madgrades.com#183), and a test
  // run is many visitors from one address; unlimited here so no page is
  // refused.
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

/** Waits until `api` answers `/healthz` with 200: it has course data. */
export async function waitForCourseData(
  api: ApiV2,
  timeoutMs: number,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      if ((await fetch(`${api.url}/healthz`)).ok) {
        return;
      }
    } catch {
      // Not listening yet.
    }
    if (Date.now() > deadline) {
      throw new Error(
        `api-v2 had no course data after ${String(timeoutMs)} ms`,
      );
    }
    await sleep(250);
  }
}
