/**
 * The busy page (src/pages/busy.astro) in every language, rendered once as a
 * worker starts, so answering with it in a spike costs next to nothing.
 *
 * Plain Node with type stripping and no packages, as it runs in the image.
 */
import type { RequestListener } from "node:http";
import { gzipSync } from "node:zlib";
import { localeCookie, locales, type Locale } from "../../i18n/locale.ts";
import { listenOnLoopback } from "../worker-pool.ts";

/** On the server's own request for the page; see src/pages/busy.astro. */
export const busyRenderHeader = "madgrades-render-busy";

export interface BusyPage {
  /** The rendered page's own headers, such as its security policy. */
  readonly headers: Readonly<Record<string, string>>;
  readonly html: Buffer;
  readonly gzip: Buffer;
}

export type BusyPages = ReadonlyMap<Locale, BusyPage>;

/** About the connection or the one render, not the page. */
const droppedHeaders = new Set([
  "connection",
  "content-length",
  "date",
  "keep-alive",
  "server-timing",
  "transfer-encoding",
]);

/** Renders the page through the site's `handler`; fails if it can't. */
export async function renderBusyPages(
  handler: RequestListener,
): Promise<BusyPages> {
  const { server, port } = await listenOnLoopback(handler);
  try {
    return new Map(
      await Promise.all(
        locales.map(async ({ locale }): Promise<[Locale, BusyPage]> => {
          // This server's own page, not an API call.
          // eslint-disable-next-line no-restricted-globals
          const response = await fetch(
            `http://127.0.0.1:${String(port)}/busy`,
            {
              headers: {
                [busyRenderHeader]: "1",
                accept: "text/html",
                cookie: `${localeCookie}=${locale}`,
              },
              redirect: "manual",
            },
          );
          const html = Buffer.from(await response.arrayBuffer());
          if (response.status !== 503) {
            throw new Error(
              `The busy page answered ${String(response.status)}`,
            );
          }
          const headers = Object.fromEntries(
            [...response.headers].filter(([name]) => !droppedHeaders.has(name)),
          );
          return [locale, { headers, html, gzip: gzipSync(html) }];
        }),
      ),
    );
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
