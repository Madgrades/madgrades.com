import { fetchArchived } from "./archive-fetch.ts";

const TERM_CODE_RE = /^\d{3,4}$/;
const PDF_ARCHIVE_RAW_BASE =
  "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main";

/**
 * The archived Registrar reports the site opens inline: the grade report
 * (`grades/<term>-grades.pdf`) and the Departmental Instructional Report
 * the enrollment counts come from (`dir/<term>-dir.pdf`).
 */
export type ArchivedReport = "grades" | "dir";

const PASSTHROUGH_HEADERS = [
  "accept-ranges",
  "content-length",
  "content-range",
  "etag",
] as const;

/**
 * Streams a UW-Madison registrar report PDF from madgrades-pdf-archive
 * with `Content-Type: application/pdf` and `Content-Disposition: inline` so
 * browsers open it inline at `#page=<N>` instead of forcing a file download.
 */
export async function handlePdfSourceRequest(
  term: string | undefined,
  request: Request,
  fetchFn: typeof fetch = fetch,
  report: ArchivedReport = "grades",
): Promise<Response> {
  if (term === undefined || !TERM_CODE_RE.test(term)) {
    return new Response("Not found", { status: 404 });
  }

  return proxyPdf(
    `${PDF_ARCHIVE_RAW_BASE}/${report}/${term}-${report}.pdf`,
    `${term}-${report}.pdf`,
    request,
    fetchFn,
  );
}

/**
 * Streams the archived PDF at `upstreamUrl` inline as `filename`, passing
 * Range through so `#page=<N>` opens without the whole file, and caching it
 * for a day: the archive's files never change. The one way the site serves
 * an archived PDF; callers check what they serve first, so it's no open
 * proxy.
 */
export async function proxyPdf(
  upstreamUrl: string,
  filename: string,
  request: Request,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  const upstreamHeaders = new Headers();
  const range = request.headers.get("range");
  if (range !== null) {
    upstreamHeaders.set("range", range);
  }

  let upstream: Response;
  try {
    upstream = await fetchArchived(
      upstreamUrl,
      { headers: upstreamHeaders },
      fetchFn,
    );
  } catch {
    return new Response("Upstream PDF unavailable", { status: 502 });
  }

  if (upstream.status === 404) {
    return new Response("Not found", { status: 404 });
  }
  if (!upstream.ok && upstream.status !== 206) {
    return new Response("Upstream PDF unavailable", { status: 502 });
  }

  const headers = new Headers({
    "content-type": "application/pdf",
    "content-disposition": `inline; filename="${filename}"`,
    "cache-control": "public, max-age=86400",
    "x-content-type-options": "nosniff",
  });
  for (const name of PASSTHROUGH_HEADERS) {
    const value = upstream.headers.get(name);
    if (value !== null) {
      headers.set(name, value);
    }
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers,
  });
}

/** Streams a term's Departmental Instructional Report (`/sources/dir`). */
export function handleDirPdfRequest(
  term: string | undefined,
  request: Request,
): Promise<Response> {
  return handlePdfSourceRequest(term, request, fetch, "dir");
}
