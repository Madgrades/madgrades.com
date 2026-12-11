import {
  Code,
  ConnectError,
  createContextKey,
  type Interceptor,
  type Transport,
} from "@connectrpc/connect";
import {
  createGrpcTransport,
  Http2SessionManager,
} from "@connectrpc/connect-node";
import type { ApiConfig } from "./api-config.ts";
import { rateLimitRetryAfter } from "./rate-limit.ts";

/** The visitor's address for a call, forwarded as X-Forwarded-For. */
export const visitorKey = createContextKey<string | undefined>(undefined, {
  description: "visitor address",
});

/**
 * The page a call is for, sent as `madgrades-page`: one ID for every call a
 * page render makes, so the API's limit counts pages rather than calls.
 */
export const pageKey = createContextKey<string | undefined>(undefined, {
  description: "page ID",
});

/**
 * The check key one of our automated checks sent, forwarded as
 * `madgrades-check` so the API counts the check's calls apart from the
 * visitors who share its network.
 */
export const checkKey = createContextKey<string | undefined>(undefined, {
  description: "check key",
});

/**
 * The waits between tries of a call api-v2 answers UNAVAILABLE, about 3 s in
 * all: long enough for a deploy to move the site's connection to the new
 * api-v2 container, or for a restarted one to open its data.
 */
const unavailableRetryDelaysMs = [50, 100, 200, 400, 800, 1600];

/**
 * Tries a call again, after each of `delaysMs`, while it fails with
 * UNAVAILABLE: the connection failed or api-v2 has no data yet. Every call
 * the site makes is a read, so a retry is safe. The call's own deadline still
 * bounds all its tries.
 */
export function retryUnavailable(delaysMs: readonly number[]): Interceptor {
  return (next) => async (request) => {
    for (const delayMs of delaysMs) {
      try {
        return await next(request);
      } catch (error) {
        if (
          !(error instanceof ConnectError) ||
          error.code !== Code.Unavailable ||
          request.signal.aborted
        ) {
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
    return next(request);
  };
}

/**
 * Tries a call once more, after `delayMs`, when the API's rate limit
 * rejects it with a `retry-after` of 1 s: a brief burst over the limit, such
 * as many pages from one shared address at once, then waits a second rather
 * than showing a person "Slow down". A longer wait is a real overload, so it
 * fails at once.
 */
export function retryRateLimitedOnce(delayMs: number): Interceptor {
  return (next) => async (request) => {
    try {
      return await next(request);
    } catch (error) {
      if (rateLimitRetryAfter(error) !== 1 || request.signal.aborted) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return next(request);
    }
  };
}

/**
 * Puts on every call the site key and this site's origin, and the visitor's
 * address and page from its context, so the API limits each visitor's pages
 * as if they called it.
 */
export function siteHeaders(config: ApiConfig): Interceptor {
  return (next) => (request) => {
    request.header.set("authorization", `Bearer ${config.siteKey}`);
    request.header.set("origin", config.siteOrigin);
    const visitor = request.contextValues.get(visitorKey);
    if (visitor !== undefined) {
      request.header.set("x-forwarded-for", visitor);
    }
    const page = request.contextValues.get(pageKey);
    if (page !== undefined) {
      request.header.set("madgrades-page", page);
    }
    const check = request.contextValues.get(checkKey);
    if (check !== undefined) {
      request.header.set("madgrades-check", check);
    }
    return next(request);
  };
}

/**
 * One gRPC transport (always HTTP/2) per process over one connection to
 * api-v2, with the site's headers on every call. A call api-v2 answers
 * UNAVAILABLE is tried again for a few seconds, and one over the rate limit
 * for a second is tried once more after it.
 */
export function createServerTransport(config: ApiConfig): Transport {
  return createGrpcTransport({
    baseUrl: config.apiUrl,
    sessionManager: new Http2SessionManager(config.apiUrl, {
      idleConnectionTimeoutMs: 60_000,
    }),
    interceptors: [
      siteHeaders(config),
      retryRateLimitedOnce(1_000),
      retryUnavailable(unavailableRetryDelaysMs),
    ],
    defaultTimeoutMs: 8_000,
  });
}
