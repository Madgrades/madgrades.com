import {
  GUIDE_ASSETS_URL,
  guideAssets,
} from "../../domain/course/guide-archive.ts";
import { proxyPdf } from "./pdf-proxy.ts";

/**
 * Streams an archived Guide PDF (`/sources/guide/<sha256>.pdf`) inline from
 * madgrades-pdf-archive's release assets, like `/sources/pdf`. Only the
 * assets in `guideAssets` are served; anything else is a 404.
 */
export function handleGuidePdfRequest(
  asset: string | undefined,
  request: Request,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  const filename = asset === undefined ? undefined : guideAssets.get(asset);
  if (asset === undefined || filename === undefined) {
    return Promise.resolve(new Response("Not found", { status: 404 }));
  }
  return proxyPdf(
    `${GUIDE_ASSETS_URL}${asset}.pdf`,
    filename,
    request,
    fetchFn,
  );
}
