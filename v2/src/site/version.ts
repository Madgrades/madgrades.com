import type { ApiVersion } from "../api/server/madgrades-api.ts";

/**
 * The /version.json answer: the course-db release the site's api-v2 serves,
 * the commit api-v2 was built from (null while it reports none) and the
 * site's own revision, so a deploy check can tell which data and which
 * builds a site serves (Madgrades/madgrades-course-db's promote workflow
 * waits for the beta to serve a release before it pins production). 503
 * while api-v2 doesn't answer, since the site then serves no data.
 */
export function versionResponse(
  api: ApiVersion | undefined,
  siteRevision: string,
): Response {
  const body = {
    dataVersion: api?.dataVersion ?? null,
    apiRevision: api?.buildRevision ?? null,
    siteRevision,
  };
  return new Response(`${JSON.stringify(body)}\n`, {
    status: api === undefined ? 503 : 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
