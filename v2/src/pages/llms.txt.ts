import type { APIRoute } from "astro";
import { SITE_ORIGIN } from "astro:env/server";
import { llmsTxt } from "../site/machine-readable/llms-txt.ts";

export const GET: APIRoute = () =>
  new Response(llmsTxt(SITE_ORIGIN), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
