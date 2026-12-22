import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { request, type ClientRequest } from "node:http";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { workerCount, workerHeapMiB } from "./worker-pool.ts";

describe("workerCount", () => {
  it("is 1 when SITE_WORKERS is unset or empty", () => {
    expect(workerCount(undefined)).toBe(1);
    expect(workerCount("")).toBe(1);
  });

  it("reads a whole number of workers", () => {
    expect(workerCount("2")).toBe(2);
    expect(workerCount("8")).toBe(8);
  });

  it.each(["0", "9", "1.5", "two", "-1"])("refuses %s", (value) => {
    expect(() => workerCount(value)).toThrow(/SITE_WORKERS/);
  });
});

describe("workerHeapMiB", () => {
  it("gives each worker half its share of the memory", () => {
    expect(workerHeapMiB(1024 * 2 ** 20, 2)).toBe(256);
    expect(workerHeapMiB(512 * 2 ** 20, 1)).toBe(256);
  });
});

const fixture = fileURLToPath(
  new URL("./worker-pool.fixture.ts", import.meta.url),
);

async function freePort(): Promise<number> {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  server.close();
  if (address === null || typeof address === "string") {
    throw new Error("no port");
  }
  return address.port;
}

/** The fixture's primary on a free port, with its output collected. */
async function startPool(env: Record<string, string> = {}) {
  const port = await freePort();
  const child = spawn(process.execPath, [fixture], {
    env: { ...process.env, ...env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk: Buffer) => (output += chunk.toString()));
  child.stderr.on("data", (chunk: Buffer) => (output += chunk.toString()));
  return { child, port, output: () => output };
}

/** A GET on a new connection each time, so requests spread over the workers. */
function get(port: number, path = "/"): Promise<string> {
  return new Promise((resolve, reject) => {
    const options = { host: "127.0.0.1", port, path, agent: false };
    request(options, (response) => {
      let body = "";
      response.on("data", (chunk: Buffer) => (body += chunk.toString()));
      response.on("end", () => {
        resolve(body);
      });
    })
      .on("error", reject)
      // A connection handed to a worker as it dies gets no answer.
      .setTimeout(2_000, function (this: ClientRequest) {
        this.destroy(new Error("timed out"));
      })
      .end();
  });
}

/** The worker pids seen answering the port, once `count` have answered. */
async function waitForPids(port: number, count: number): Promise<Set<string>> {
  const pids = new Set<string>();
  const deadline = Date.now() + 15_000;
  while (pids.size < count && Date.now() < deadline) {
    try {
      pids.add((await get(port)).split(" ")[0] ?? "");
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  return pids;
}

function exitOf(child: ChildProcess): Promise<number | null> {
  return child.exitCode === null
    ? once(child, "exit").then(([code]) => code as number | null)
    : Promise.resolve(child.exitCode);
}

describe("superviseWorkers", () => {
  let running: ChildProcess | undefined;
  afterEach(() => {
    running?.kill("SIGKILL");
    running = undefined;
  });

  it("starts the workers, each with its heap limit and own warm-up port", async () => {
    const pool = await startPool();
    running = pool.child;
    const pids = await waitForPids(pool.port, 2);
    expect(pids.size).toBe(2);
    const answer = await get(pool.port);
    expect(answer).toMatch(/^\d+ \d+ .*--max-old-space-size=\d+/);
    const warmupPort = answer.split(" ")[1] ?? "";
    expect(warmupPort).not.toBe(String(pool.port));
    expect(await get(Number(warmupPort))).toMatch(/^warmup \d+/);
  }, 20_000);

  it("starts another worker when one dies", async () => {
    const pool = await startPool();
    running = pool.child;
    const before = await waitForPids(pool.port, 2);
    const [dead] = before;
    process.kill(Number(dead), "SIGKILL");
    const deadline = Date.now() + 15_000;
    let after = new Set<string>();
    while (Date.now() < deadline) {
      after = await waitForPids(pool.port, 2);
      if (after.size === 2 && !after.has(dead ?? "")) {
        break;
      }
    }
    expect([...after].filter((pid) => !before.has(pid))).toHaveLength(1);
    expect(pool.output()).toContain(
      `Worker ${dead ?? ""} exited (signal SIGKILL`,
    );
  }, 30_000);

  it("lets one worker claim an id, whichever gets asked", async () => {
    const pool = await startPool();
    running = pool.child;
    await waitForPids(pool.port, 2);
    const answers: string[] = [];
    const pids = new Set<string>();
    while (pids.size < 2 && answers.length < 50) {
      const answer = await get(pool.port, "/claim");
      answers.push(answer);
      pids.add(answer.split(" ")[0] ?? "");
    }
    expect(pids.size).toBe(2);
    expect(answers.filter((answer) => answer.endsWith(" first"))).toHaveLength(
      1,
    );
  }, 20_000);

  it("finishes requests in flight on SIGTERM, then exits 0", async () => {
    const pool = await startPool();
    running = pool.child;
    await waitForPids(pool.port, 2);
    const slow = get(pool.port, "/slow");
    await new Promise((resolve) => setTimeout(resolve, 100));
    pool.child.kill("SIGTERM");
    expect(await slow).toMatch(/^\d+/);
    expect(await exitOf(pool.child)).toBe(0);
  }, 20_000);

  it("stops with an error when workers die before they serve", async () => {
    const pool = await startPool({ FIXTURE_FAIL: "1" });
    running = pool.child;
    expect(await exitOf(pool.child)).toBe(1);
    expect(pool.output()).toContain("before the server started");
  }, 20_000);
});
