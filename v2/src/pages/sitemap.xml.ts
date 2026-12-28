import type { APIRoute } from "astro";
import { SITE_ORIGIN } from "astro:env/server";
import { apiForRequest } from "../api/server/site-api.ts";
import { isLaunched } from "../site/flags/flag-evaluation.ts";
import { labsOpen } from "../site/flags/flag-settings.ts";
import { sitemapXml } from "../site/machine-readable/sitemap-xml.ts";

export const GET: APIRoute = async ({ request, clientAddress, locals }) => {
  const api = apiForRequest(request, clientAddress, locals.apiTiming);
  // A failed read throws, which answers with the error page, never cached: a
  // crawler keeps the sitemap it has rather than take one with pages missing.
  const [subjects, courseCodes, majors] = await Promise.all([
    api.subjects(),
    api.gradedCourseCodes(),
    isLaunched(locals.flags, "majors") ? api.majors() : undefined,
  ]);
  const xml = sitemapXml(SITE_ORIGIN, subjects, courseCodes, {
    labs: labsOpen,
    majorSlugs: majors?.map((major) => major.slug),
  });
  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
};
