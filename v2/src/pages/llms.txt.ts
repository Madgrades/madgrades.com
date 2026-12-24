import type { APIRoute } from "astro";
import { SITE_ORIGIN } from "astro:env/server";
import { isLaunched } from "../site/flags/flag-evaluation.ts";
import { llmsTxt } from "../site/machine-readable/llms-txt.ts";

export const GET: APIRoute = ({ locals: { flags } }) => {
  const text = llmsTxt(SITE_ORIGIN, {
    majors: isLaunched(flags, "majors"),
    requisites: isLaunched(flags, "prerequisites"),
    catalogTags: isLaunched(flags, "catalog-tags"),
  });
  return new Response(text, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
};
