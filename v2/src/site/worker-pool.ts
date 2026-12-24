/**
 * The site's server processes. With SITE_WORKERS above 1, a primary keeps
 * that many workers serving the same port (Node's `cluster`), so one page's
 * render no longer waits for another's on a single event loop (#953). The
 * built `dist/server/start.mjs` (integrations/preload-pages.ts) uses it.
 *
 * Plain Node with type stripping and no packages, as it runs in the image.
 */
import cluster, { type Worker } from "node:cluster";
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { totalmem } from "node:os";
import { answerClaims } from "./worker-claims.ts";

/** The most workers SITE_WORKERS may ask for. */
const maxWorkers = 8;
/** About the heap one worker fills in production, for the warning below. */
const lowHeapMiB = 200;
/** The pause before a worker that died after serving is replaced. */
const restartDelayMs = 1_000;

/**
 * How many server processes SITE_WORKERS asks for: 1 when unset, otherwise a
 * whole number from 1 to `maxWorkers`. Anything else stops the server at
 * start, so a typo can't quietly leave one worker.
 */
export function workerCount(value: string | undefined): number {
  if (value === undefined || value === "") {
    return 1;
  }
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1 || count > maxWorkers) {
    throw new Error(
      `SITE_WORKERS must be a whole number from 1 to ${String(maxWorkers)}, not "${value}"`,
    );
  }
  return count;
}

/**
 * Each worker's V8 old-space limit, in MiB: half its share of the memory
 * the container may use. Node sizes each process's heap from the whole
 * container's limit, so without this the workers together could grow past
 * it and be killed; half a share is about what one process gets today
 * under 512 MiB (259 MiB), leaving the rest for buffers and code.
 */
export function workerHeapMiB(memoryBytes: number, workers: number): number {
  return Math.floor(memoryBytes / 2 ** 20 / workers / 2);
}

/** The memory this process may use: its cgroup's limit, or the machine's. */
function availableMemory(): number {
  const total = totalmem();
  const constrained = process.constrainedMemory();
  return constrained > 0 && constrained < total ? constrained : total;
}

/** Whether Node was started with its own heap limit, which then wins. */
function hasHeapLimit(): boolean {
  const flag = "--max-old-space-size";
  return (
    process.execArgv.some((arg) => arg.startsWith(flag)) ||
    (process.env.NODE_OPTIONS ?? "").includes(flag)
  );
}

export interface PoolOptions {
  readonly workers: number;
  /** The port the workers share; a worker serving it has started. */
  readonly port: number;
  /** How long a stop waits for workers to finish before killing them. */
  readonly stopTimeoutMs: number;
}

/**
 * Runs this process as the primary: starts `workers` workers, starts a new
 * one a second after one dies, and on SIGTERM or SIGINT passes SIGTERM on to
 * every worker (Docker signals only PID 1), waits for them to finish their
 * requests and exits. It also answers the workers' claims
 * (src/site/worker-claims.ts). A first worker that dies before it serves the
 * port, such as on a bad setting, stops the whole server, as a single
 * process would, so a broken image fails its health check instead of
 * restarting forever.
 */
export function superviseWorkers(options: PoolOptions): void {
  const heapMiB = workerHeapMiB(availableMemory(), options.workers);
  const execArgv = hasHeapLimit()
    ? process.execArgv
    : [...process.execArgv, `--max-old-space-size=${String(heapMiB)}`];
  if (!hasHeapLimit() && heapMiB < lowHeapMiB) {
    console.error(
      `Each worker's heap is capped at ${String(heapMiB)} MiB, below the ${String(lowHeapMiB)} MiB one worker uses; raise the memory limit or use fewer workers`,
    );
  }
  cluster.setupPrimary({ execArgv });
  answerClaims();

  let stopping = false;
  let exitCode = 0;
  // Until every first worker has served, a worker that dies before serving
  // means a broken image or setting; after, a replacement gets retried.
  let firstServed = 0;
  let started = false;
  // Its own count: cluster.workers may still list a worker at its "exit".
  const running = new Set<Worker>();

  const stop = (code: number) => {
    if (stopping) {
      return;
    }
    stopping = true;
    exitCode = code;
    if (running.size === 0) {
      process.exit(exitCode);
    }
    for (const worker of running) {
      worker.process.kill("SIGTERM");
    }
    setTimeout(() => {
      console.error("Workers still running at the stop timeout; killing them");
      for (const worker of running) {
        worker.process.kill("SIGKILL");
      }
      process.exit(exitCode);
    }, options.stopTimeoutMs).unref();
  };

  const start = () => {
    const worker = cluster.fork();
    running.add(worker);
    const pid = String(worker.process.pid);
    let serving = false;
    worker.on("listening", (address) => {
      if (address.port === options.port && !serving) {
        serving = true;
        if (!started && ++firstServed === options.workers) {
          started = true;
        }
      }
    });
    worker.on("error", (error) => {
      console.error(`Worker ${pid}:`, error);
    });
    worker.once("exit", (code, signal) => {
      running.delete(worker);
      // Either may be null at run time, whatever the types say.
      const how = `signal ${(signal as string | null) ?? "none"}, code ${String(code)}`;
      if (stopping) {
        if (running.size === 0) {
          process.exit(exitCode);
        }
      } else if (!started) {
        console.error(
          `Worker ${pid} exited (${how}) before the server started; stopping`,
        );
        stop(1);
      } else {
        // The pause keeps a worker that keeps crashing from taking the CPU
        // the others serve with, since each start loads every page.
        console.error(`Worker ${pid} exited (${how}); starting another`);
        setTimeout(() => {
          if (!stopping) {
            start();
          }
        }, restartDelayMs);
      }
    });
  };

  process.once("SIGTERM", () => {
    stop(0);
  });
  process.once("SIGINT", () => {
    stop(0);
  });
  for (let i = 0; i < options.workers; i++) {
    start();
  }
  console.log(
    `Primary ${String(process.pid)} started ${String(options.workers)} workers` +
      (hasHeapLimit() ? "" : `, heap ${String(heapMiB)} MiB each`),
  );
}

/** A server answering with `handler` on a free loopback port. */
export async function listenOnLoopback(
  handler: RequestListener,
): Promise<{ readonly server: Server; readonly port: number }> {
  const server = createServer(handler);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen({ host: "127.0.0.1", port: 0, exclusive: true }, resolve);
  });
  return { server, port: (server.address() as AddressInfo).port };
}

/**
 * A server on a loopback port of this worker's own, answering with the
 * site's `handler`, whose port goes in WARMUP_PORT. The cache warm-up
 * renders pages through it (src/api/server/site-api.ts): through the shared
 * port, a render would land on any worker and fill that worker's cache, not
 * this one's.
 */
export async function listenForWarmup(
  handler: RequestListener,
): Promise<Server> {
  const { server, port } = await listenOnLoopback(handler);
  process.env.WARMUP_PORT = String(port);
  return server;
}
