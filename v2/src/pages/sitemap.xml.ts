import type { APIRoute } from "astro";
import { SITE_ORIGIN } from "astro:env/server";
import { apiForRequest } from "../api/server/site-api.ts";
import { sitemapXml } from "../site/machine-readable/sitemap-xml.ts";

export const GET: APIRoute = async ({ request, clientAddress, locals }) => {
  const api = apiForRequest(request, clientAddress, locals.apiTiming);
  // A failed read throws, which answers with the error page, never cached: a
  // crawler keeps the sitemap it has rather than take one with pages missing.
  const [subjects, courseCodes] = await Promise.all([
    api.subjects(),
    api.gradedCourseCodes(),
  ]);
  return new Response(sitemapXml(SITE_ORIGIN, subjects, courseCodes), {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
};
