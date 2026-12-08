import {
  createContextKey,
  type Interceptor,
  type Transport,
} from "@connectrpc/connect";
import {
  createGrpcTransport,
  Http2SessionManager,
} from "@connectrpc/connect-node";
import type { ApiConfig } from "./api-config.ts";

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
    return next(request);
  };
}

/**
 * One gRPC transport (always HTTP/2) per process over one connection to
 * api-v2, with the site's headers on every call.
 */
export function createServerTransport(config: ApiConfig): Transport {
  return createGrpcTransport({
    baseUrl: config.apiUrl,
    sessionManager: new Http2SessionManager(config.apiUrl, {
      idleConnectionTimeoutMs: 60_000,
    }),
    interceptors: [siteHeaders(config)],
    defaultTimeoutMs: 8_000,
  });
}
