import {
  API_URL,
  SITE_KEY,
  SITE_ORIGIN,
  TRUSTED_PROXY,
} from "astro:env/server";
import type { ApiTiming } from "./api-timing.ts";
import { checkKeyFromCookies } from "./check-key.ts";
import { MadgradesApi, type VisitorApi } from "./madgrades-api.ts";
import { createServerTransport } from "./transport.ts";
import { visitorAddress } from "./visitor-address.ts";

const api = new MadgradesApi(
  createServerTransport({
    apiUrl: API_URL,
    siteKey: SITE_KEY,
    siteOrigin: SITE_ORIGIN,
  }),
);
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
