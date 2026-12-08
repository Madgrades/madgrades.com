import type { APIRoute } from "astro";
import { apiAnswers } from "../api/server/site-api.ts";

/**
 * GET /healthz: 200 when this server is up and api-v2 answers, 503 when it
 * doesn't, so it can't serve a course page. The container's healthcheck
 * asks it, and deploys wait for it before they stop the old container.
 */
export const GET: APIRoute = async () => {
  const ok = await apiAnswers();
  return new Response(ok ? "ok\n" : "api-v2 doesn't answer\n", {
    status: ok ? 200 : 503,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
};
