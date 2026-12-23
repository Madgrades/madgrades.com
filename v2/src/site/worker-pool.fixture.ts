// A stand-in for the built start.mjs that worker-pool.test.ts runs: workers
// answer with their pid, `/slow` after 500 ms, `/claim` with whether they
// were first to claim "link", and stop on SIGTERM as the site does. FIXTURE_FAIL=1 makes every worker exit before it listens.
import cluster from "node:cluster";
import { createServer } from "node:http";
import { claimOnce } from "./worker-claims.ts";
import { listenForWarmup, superviseWorkers } from "./worker-pool.ts";

const port = Number(process.env.PORT);
if (cluster.isPrimary) {
  superviseWorkers({ workers: 2, port, stopTimeoutMs: 5_000 });
} else if (process.env.FIXTURE_FAIL === "1") {
  process.exit(3);
} else {
  const handler = (url: string | undefined, end: (body: string) => void) => {
    const body = `${String(process.pid)} ${process.env.WARMUP_PORT ?? ""} ${process.execArgv.join(" ")}`;
    if (url === "/claim") {
      void claimOnce("link", Date.now() / 1000 + 60).then((first) => {
        end(`${String(process.pid)} ${first ? "first" : "again"}`);
      });
    } else if (url === "/slow") {
      setTimeout(() => {
        end(body);
      }, 500);
    } else {
      end(body);
    }
  };
  const warmup = await listenForWarmup((request, response) => {
    handler(request.url, (body) => response.end(`warmup ${body}`));
  });
  const server = createServer((request, response) => {
    handler(request.url, (body) => response.end(body));
  });
  server.listen(port);
  process.once("SIGTERM", () => {
    warmup.close();
    server.close(() => process.exit(0));
  });
}
