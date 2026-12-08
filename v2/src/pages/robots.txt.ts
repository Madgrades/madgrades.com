import type { APIRoute } from "astro";
import { SITE_ORIGIN } from "astro:env/server";
import { robotsTxt } from "../site/machine-readable/robots-txt.ts";

export const GET: APIRoute = () =>
  new Response(robotsTxt(SITE_ORIGIN), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
