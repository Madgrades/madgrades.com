import {
  API_URL,
  CACHE_WARMUP,
  SITE_KEY,
  SITE_ORIGIN,
  TRUSTED_PROXY,
} from "astro:env/server";
import { ApiTiming } from "./api-timing.ts";
import {
  PageTraffic,
  rankedPages,
  warmPages,
  warmupPages,
  warmupPaths,
} from "./cache-warmup.ts";
import { checkKeyFromCookies } from "./check-key.ts";
import {
  MadgradesApi,
  type ApiVersion,
  type VisitorApi,
} from "./madgrades-api.ts";
import { createServerTransport } from "./transport.ts";
import { visitorAddress } from "./visitor-address.ts";

const api = new MadgradesApi(
  createServerTransport({
    apiUrl: API_URL,
    siteKey: SITE_KEY,
    siteOrigin: SITE_ORIGIN,
  }),
);

/** Pages visitors asked for since the server started, for the warm-up. */
const traffic = new PageTraffic();
/**
 * Marks the warm-up's own requests, so they fill the release being warmed
 * and don't count as traffic. New each start; no one else can know it.
 */
const warmupToken = crypto.randomUUID();
const warmupHeader = "madgrades-warmup";

/** Renders a page through this server, as a visitor's request would. */
async function renderHere(path: string, signal: AbortSignal): Promise<void> {
  // A worker's own port when SITE_WORKERS runs several (src/site/worker-pool.ts).
  const port = process.env.WARMUP_PORT ?? process.env.PORT ?? "8080";
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    signal,
    headers: {
      accept: "text/html",
      "accept-language": "en",
      [warmupHeader]: warmupToken,
    },
  });
  await response.arrayBuffer();
  if (!response.ok) {
    throw new Error(`HTTP ${String(response.status)}`);
  }
}

// Production servers only: a dev server compiles each page on its first
// request, and the timing and e2e runs turn it off.
if (import.meta.env.PROD && CACHE_WARMUP) {
  api.onNewVersion(async (version, signal) => {
    const started = performance.now();
    const ranked = await rankedPages(api.forWarmup(version, new ApiTiming()));
    const paths = warmupPaths(traffic.top(warmupPages), ranked, warmupPages);
    const result = await warmPages(paths, renderHere, signal);
    console.log(
      `Cache warm-up for ${version}: ${String(result.rendered)} pages, ` +
        `${String(result.failed)} failed, in ${String(Math.round(performance.now() - started))} ms`,
    );
  });
}
// Started as the server loads, so the first visitor finds the connection
// to api-v2 open and the data version known.
api.dataVersion({});

/**
 * The API for a page request, limited per visitor by the API, or as one of
 * our checks when it carries the check cookie. Its calls go in `timing`,
 * the request's `Server-Timing` (src/middleware.ts).
 */
export function apiForRequest(
  request: Request,
  clientAddress: string | undefined,
  timing: ApiTiming,
): VisitorApi {
  const warmupVersion = api.warmupVersion;
  if (
    request.headers.get(warmupHeader) === warmupToken &&
    warmupVersion !== undefined
  ) {
    return api.forWarmup(warmupVersion, timing);
  }
  return api.forVisitor(
    visitorAddress({
      forwardedFor: request.headers.get("x-forwarded-for"),
      connectionAddress: clientAddress,
      trustedProxy: TRUSTED_PROXY,
    }),
    timing,
    checkKeyFromCookies(request.headers.get("cookie")),
  );
}

/** Whether api-v2 answers within 2 s, for the /healthz route. */
export function apiAnswers(): Promise<boolean> {
  return api.answers(2_000);
}

/**
 * The release api-v2 serves now and the commit it was built from, or
 * undefined when it doesn't answer.
 */
export function apiVersion(): Promise<ApiVersion | undefined> {
  return api.currentVersion(2_000);
}

/**
 * Counts a visitor's page view for the next warm-up; the warm-up's own
 * renders don't count.
 */
export function recordPageView(request: Request, url: URL): void {
  if (request.headers.get(warmupHeader) !== warmupToken) {
    traffic.record(url.pathname);
  }
}
