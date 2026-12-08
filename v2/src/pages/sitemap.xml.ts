import type { APIRoute } from "astro";
import { SITE_ORIGIN } from "astro:env/server";
import { apiForRequest } from "../api/server/site-api.ts";
import { sitemapXml } from "../site/machine-readable/sitemap-xml.ts";

export const GET: APIRoute = async ({ request, clientAddress }) => {
  const subjects = await apiForRequest(request, clientAddress).subjects();
  return new Response(sitemapXml(SITE_ORIGIN, subjects), {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
};
