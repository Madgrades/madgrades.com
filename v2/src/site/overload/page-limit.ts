/**
 * How many pages one server process builds at once. Past what its CPU can
 * keep up with, every page would wait for every other until their API calls
 * ran out of time and all of them failed (#992). So a few build, a few more
 * wait their turn, and the rest are answered at once with the busy page.
 *
 * Plain Node with type stripping and no packages, as it runs in the image.
 */
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { localeCookie, negotiateLocale } from "../../i18n/locale.ts";
import { cookieValue } from "../cookie.ts";
import type { BusyPages } from "./busy-pages.ts";

/** Pages building at once: enough to fill a CPU while some wait on the API. */
const maxBuilding = 8;
/**
 * Pages waiting: about a second and a half of production's work per process,
 * so a crawler asking for 100 pages at once waits instead of failing (#1048).
 * More would reach `waitTimeoutMs` in a long spike and be turned away late.
 */
const maxWaiting = 72;
/**
 * A page still waiting after this long is turned away, so a slow API can't
 * make people wait through several rounds of its own deadline.
 */
const waitTimeoutMs = 3_000;
/**
 * A page gives up its place after this long even if it hasn't finished, so
 * a few visitors who read slowly can't hold every place.
 */
const placeTimeoutMs = 10_000;
/** For crawlers, which wait this long; browsers use the page's own script. */
const retryAfterSeconds = 60;
/** The most often the log says pages were turned away. */
const logEveryMs = 10_000;

/** First path segments that aren't pages: probes, preferences and data. */
const unlimited = new Set([
  "_astro",
  "flags",
  "healthz",
  "lang",
  "og",
  "readyz",
  "sources",
  "suggest",
  "timeframe",
]);

/** What an open shortlist loads its courses from. */
const shortlistData = "/shortlist/courses";

/**
 * Whether a request is for a page, which costs the CPU a render. Files, the
 * data an open page loads and the health checks are never turned away.
 * `fetchDest` is the browser's Sec-Fetch-Dest: "empty" when a page's script
 * asked, as the instructor filter does for the page's own address.
 */
export function isPageRequest(
  method: string,
  url: string,
  fetchDest?: string,
): boolean {
  if ((method !== "GET" && method !== "HEAD") || fetchDest === "empty") {
    return false;
  }
  const path = url.split("?", 1)[0] ?? "";
  const segments = path.split("/");
  return (
    path !== shortlistData &&
    !unlimited.has(segments[1] ?? "") &&
    !(segments.at(-1) ?? "").includes(".")
  );
}

export interface PageLimits {
  readonly building: number;
  readonly waiting: number;
  readonly waitTimeoutMs: number;
  readonly placeTimeoutMs: number;
}

/** Puts the limit in front of `server`'s own request listeners. */
export function limitPages(
  server: Server,
  busyPages: BusyPages,
  limits: PageLimits = {
    building: maxBuilding,
    waiting: maxWaiting,
    waitTimeoutMs,
    placeTimeoutMs,
  },
): void {
  const listeners = server.listeners("request") as ((
    request: IncomingMessage,
    response: ServerResponse,
  ) => void)[];
  server.removeAllListeners("request");
  const answer = (request: IncomingMessage, response: ServerResponse) => {
    for (const listener of listeners) {
      listener.call(server, request, response);
    }
  };

  let building = 0;
  const waiting = new Set<() => void>();
  const build = (request: IncomingMessage, response: ServerResponse) => {
    building++;
    let held = true;
    const leave = () => {
      if (!held) {
        return;
      }
      held = false;
      clearTimeout(timer);
      building--;
      const [next] = waiting;
      next?.();
    };
    const timer = setTimeout(leave, limits.placeTimeoutMs);
    timer.unref();
    response.once("close", () => {
      if (response.headersSent) {
        leave();
        return;
      }
      // The visitor left early, but the page is still being built: keep the
      // place until it is ready to send, or leaving would beat the limit.
      const writeHead = response.writeHead.bind(response);
      response.writeHead = ((...args: Parameters<typeof writeHead>) => {
        leave();
        return writeHead(...args);
      }) as typeof writeHead;
    });
    answer(request, response);
  };

  const logTurnedAway = turnedAwayLog();
  const turnAway = (request: IncomingMessage, response: ServerResponse) => {
    logTurnedAway();
    sendBusy(request, response, busyPages);
  };
  server.on("request", (request: IncomingMessage, response: ServerResponse) => {
    const { method = "", url = "", headers } = request;
    if (!isPageRequest(method, url, headers["sec-fetch-dest"]?.toString())) {
      answer(request, response);
    } else if (building < limits.building) {
      build(request, response);
    } else if (waiting.size < limits.waiting) {
      const stopWaiting = () => {
        waiting.delete(start);
        clearTimeout(timer);
        response.off("close", stopWaiting);
      };
      const start = () => {
        stopWaiting();
        build(request, response);
      };
      const timer = setTimeout(() => {
        stopWaiting();
        turnAway(request, response);
      }, limits.waitTimeoutMs);
      // A visitor who left while waiting gives up their turn.
      response.once("close", stopWaiting);
      waiting.add(start);
    } else {
      turnAway(request, response);
    }
  });
}

function sendBusy(
  request: IncomingMessage,
  response: ServerResponse,
  pages: BusyPages,
): void {
  const { headers } = request;
  const page = pages.get(
    negotiateLocale(
      cookieValue(headers.cookie, localeCookie),
      headers["accept-language"] ?? null,
    ),
  );
  if (page === undefined) {
    throw new Error("The busy page is missing a language");
  }
  const zipped = /\bgzip\b/.test(headers["accept-encoding"] ?? "");
  const body = zipped ? page.gzip : page.html;
  response.writeHead(503, {
    ...page.headers,
    ...(zipped ? { "content-encoding": "gzip" } : {}),
    "content-length": String(body.length),
    "retry-after": String(retryAfterSeconds),
  });
  response.end(request.method === "HEAD" ? undefined : body);
}

/** Counts pages turned away and logs the count at most every `logEveryMs`. */
function turnedAwayLog(): () => void {
  let count = 0;
  return () => {
    if (count++ === 0) {
      setTimeout(() => {
        console.warn(`Busy: turned away ${String(count)} pages`);
        count = 0;
      }, logEveryMs).unref();
    }
  };
}
