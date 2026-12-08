import {
  API_URL,
  SITE_KEY,
  SITE_ORIGIN,
  TRUSTED_PROXY,
} from "astro:env/server";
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

/** The API for a page request, limited per visitor by the API. */
export function apiForRequest(
  request: Request,
  clientAddress: string | undefined,
): VisitorApi {
  return api.forVisitor(
    visitorAddress({
      forwardedFor: request.headers.get("x-forwarded-for"),
      connectionAddress: clientAddress,
      trustedProxy: TRUSTED_PROXY,
    }),
  );
}
