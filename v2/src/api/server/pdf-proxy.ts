const TERM_CODE_RE = /^\d{3,4}$/;
const PDF_ARCHIVE_RAW_BASE =
  "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades";

const PASSTHROUGH_HEADERS = [
  "accept-ranges",
  "content-length",
  "content-range",
  "etag",
] as const;

/** A saved Guide edition's folder and file, such as `2026-27-spring`, `courses.pdf`. */
const GUIDE_EDITION_RE = /^\d{4}-\d{2}(?:-[a-z0-9]+)*$/;
const GUIDE_FILE_RE = /^[a-z]+\.pdf$/;
const ARCHIVE_RAW_BASE =
  "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/catalog";
const ARCHIVE_ASSETS =
  "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets";

/**
 * Streams a UW-Madison registrar grade report PDF from madgrades-pdf-archive
 * with `Content-Type: application/pdf` and `Content-Disposition: inline` so
 * browsers open it inline at `#page=<N>` instead of forcing a file download.
 */
export async function handlePdfSourceRequest(
  term: string | undefined,
  request: Request,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  if (term === undefined || !TERM_CODE_RE.test(term)) {
    return new Response("Not found", { status: 404 });
  }
  return streamPdf(
    `${PDF_ARCHIVE_RAW_BASE}/${term}-grades.pdf`,
    `${term}-grades.pdf`,
    request,
    fetchFn,
  );
}

/**
 * Streams a saved Guide PDF, such as the 2026-27 spring `courses.pdf`, inline
 * like a grade report. madgrades-pdf-archive keeps these as release assets
 * named by their sha256, which the edition's `files.tsv` lists.
 */
export async function handleGuidePdfRequest(
  edition: string | undefined,
  file: string | undefined,
  request: Request,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  if (
    edition === undefined ||
    file === undefined ||
    !GUIDE_EDITION_RE.test(edition) ||
    !GUIDE_FILE_RE.test(file)
  ) {
    return new Response("Not found", { status: 404 });
  }
  let manifest: Response;
  try {
    manifest = await fetchFn(`${ARCHIVE_RAW_BASE}/${edition}/files.tsv`);
  } catch {
    return new Response("Upstream PDF unavailable", { status: 502 });
  }
  if (manifest.status === 404) {
    return new Response("Not found", { status: 404 });
  }
  if (!manifest.ok) {
    return new Response("Upstream PDF unavailable", { status: 502 });
  }
  const [header = "", ...rows] = (await manifest.text()).split("\n");
  const columns = header.split("\t");
  const nameAt = columns.indexOf("name");
  const assetAt = columns.indexOf("asset");
  const asset = rows
    .map((row) => row.split("\t"))
    .find((cells) => cells[nameAt] === file)?.[assetAt];
  if (asset === undefined || !/^[0-9a-f]{64}\.pdf$/.test(asset)) {
    return new Response("Not found", { status: 404 });
  }
  return streamPdf(
    `${ARCHIVE_ASSETS}/${asset}`,
    `${edition}-${file}`,
    request,
    fetchFn,
  );
}

async function streamPdf(
  url: string,
  filename: string,
  request: Request,
  fetchFn: typeof fetch,
): Promise<Response> {
  const upstreamHeaders = new Headers();
  const range = request.headers.get("range");
  if (range !== null) {
    upstreamHeaders.set("range", range);
  }

  let upstream: Response;
  try {
    upstream = await fetchFn(url, { headers: upstreamHeaders });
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
