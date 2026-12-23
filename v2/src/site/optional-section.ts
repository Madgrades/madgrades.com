import { ConnectError } from "@connectrpc/connect";
import { noStoreCacheControl } from "./cache-control.ts";

/**
 * The data for a section a page can leave off, such as a chart, or undefined
 * when api-v2 fails the call with any error: down (UNAVAILABLE after the
 * transport's retries), over the rate limit after its one retry, past the
 * deadline, or anything else it answers. The page then renders without the
 * section rather than as a 500, and the error is logged once here. An error
 * that isn't the API's, such as a bug converting its answer, still throws.
 *
 * A page missing a section is marked `no-store` on `response`, so Cloudflare
 * doesn't serve it to everyone after the API recovers.
 */
export async function optionalSection<T>(
  response: { readonly headers: Headers },
  section: string,
  call: Promise<T>,
): Promise<T | undefined> {
  try {
    return await call;
  } catch (error) {
    if (!(error instanceof ConnectError)) {
      throw error;
    }
    console.error(`${section} left off the page`, error);
    response.headers.set("cache-control", noStoreCacheControl);
    return undefined;
  }
}
