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
 * One gRPC transport (always HTTP/2) per process over one connection to api-v2. Every
 * call carries the site key and this site's origin, and the visitor's address
 * from its context, so the API limits each visitor as if they called it.
 */
export function createServerTransport(config: ApiConfig): Transport {
  const siteHeaders: Interceptor = (next) => (request) => {
    request.header.set("authorization", `Bearer ${config.siteKey}`);
    request.header.set("origin", config.siteOrigin);
    const visitor = request.contextValues.get(visitorKey);
    if (visitor !== undefined) {
      request.header.set("x-forwarded-for", visitor);
    }
    return next(request);
  };
  return createGrpcTransport({
    baseUrl: config.apiUrl,
    sessionManager: new Http2SessionManager(config.apiUrl, {
      idleConnectionTimeoutMs: 60_000,
    }),
    interceptors: [siteHeaders],
    defaultTimeoutMs: 8_000,
  });
}
