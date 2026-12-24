import { writeFile } from "node:fs/promises";
import type { AstroIntegration } from "astro";

/** The built file that starts the server; run it in place of `entry.mjs`. */
export const startFile = "start.mjs";

const pagePrefix = "\0virtual:astro:page:src/";
const middleware = "\0virtual:astro:middleware";

/**
 * Docker stops the container with SIGTERM, which Node, as PID 1 with no
 * handler, ignores until Docker kills it mid-request. Instead the server stops
 * accepting connections, so new ones go to the container replacing it,
 * finishes the requests in flight, closes keep-alive connections as they go
 * idle, and exits; at the latest after 25 s, within the 30 s stop grace
 * period the deploy gives it.
 */
const gracefulShutdown = [
  'process.once("SIGTERM", () => {',
  "  const http = server.server;",
  "  warmup?.close();",
  "  http.close();",
  "  http.closeIdleConnections();",
  "  setInterval(() => http.closeIdleConnections(), 250).unref();",
  "  setTimeout(() => process.exit(0), 25_000).unref();",
  "  void done.then(() => process.exit(0));",
  "});",
];

/**
 * Caddy keeps idle connections to the site for 2 minutes (its default
 * `keepalive`); Node closes them after 5 s, so Caddy would reconnect after
 * any pause and could send a request on a connection Node is closing. The
 * server keeps them a little longer than Caddy instead, so Caddy decides.
 */
const keepAlive = [
  "server.server.keepAliveTimeout = 125_000;",
  "server.server.headersTimeout = 126_000;",
];

/**
 * With SITE_WORKERS above 1, the process is a primary that keeps that many
 * workers on the port, and each worker runs the code below
 * (src/site/worker-pool.ts). The image copies that file beside `dist/`, so
 * the path holds there as in the repo. The primary waits 27 s for workers to
 * stop, after their own 25 s and within the 30 s grace period.
 */
const workerPoolImport = [
  "import {",
  "  listenForWarmup,",
  "  superviseWorkers,",
  "  workerCount,",
  '} from "../../src/site/worker-pool.ts";',
];

/**
 * Each worker builds a limited number of pages at once and answers the rest
 * with a busy page it rendered before listening (src/site/overload/). The
 * limit wraps the server's listeners, so a page turned away costs no render.
 */
const pageLimitImport = [
  'import { renderBusyPages } from "../../src/site/overload/busy-pages.ts";',
  'import { limitPages } from "../../src/site/overload/page-limit.ts";',
];

/**
 * Writes `dist/server/start.mjs`, which loads the middleware and every
 * page's code, then starts the server, with keep-alive longer than Caddy's. Astro loads them on a route's first
 * request, which cost the first visitor after a restart about 65 ms
 * (madgrades.com#195); loaded before listening, no visitor waits on it.
 * It also shuts the server down gracefully on SIGTERM.
 */
export function preloadPages(): AstroIntegration {
  let serverDir: URL | undefined;
  let modules: string[] = [];
  return {
    name: "madgrades:preload-pages",
    hooks: {
      "astro:config:done": ({ config }) => {
        serverDir = config.build.server;
      },
      "astro:build:ssr": ({ manifest }) => {
        modules = Object.entries(manifest.entryModules)
          .filter(([id]) => id === middleware || id.startsWith(pagePrefix))
          .map(([, file]) => file);
      },
      "astro:build:done": async () => {
        if (serverDir === undefined || modules.length === 0) {
          throw new Error("preload-pages: no server build to preload");
        }
        const imports = modules
          .map((file) => `  import(${JSON.stringify(`./${file}`)}),`)
          .join("\n");
        await writeFile(
          new URL(startFile, serverDir),
          [
            "// Written by integrations/preload-pages.ts.",
            'import cluster from "node:cluster";',
            ...workerPoolImport,
            ...pageLimitImport,
            "const workers = workerCount(process.env.SITE_WORKERS);",
            "if (workers > 1 && cluster.isPrimary) {",
            "  superviseWorkers({",
            "    workers,",
            '    port: Number(process.env.PORT ?? "8080"),',
            "    stopTimeoutMs: 27_000,",
            "  });",
            "} else {",
            'process.env.ASTRO_NODE_AUTOSTART = "disabled";',
            'const { startServer, handler } = await import("./entry.mjs");',
            "const warmup = cluster.isWorker ? await listenForWarmup(handler) : undefined;",
            "await Promise.all([",
            imports,
            "]);",
            "const busyPages = await renderBusyPages(handler);",
            "const { server, done } = startServer();",
            "limitPages(server.server, busyPages);",
            "done.catch((error) => {",
            "  console.error(error);",
            "  process.exit(1);",
            "});",
            ...keepAlive,
            ...gracefulShutdown,
            "}",
            "",
          ].join("\n"),
        );
      },
    },
  };
}
