import { ConnectError } from "@connectrpc/connect";

/**
 * The data for a section a page can leave off, such as a chart, or undefined
 * when api-v2 fails the call: it is down (UNAVAILABLE after the transport's
 * retries), over the rate limit after its one retry, or past the deadline.
 * The page then renders without the section rather than as a 500, and the
 * error is logged once here. Not found is already undefined from the call
 * itself, and an error that isn't the API's, such as a bug converting its
 * answer, still throws.
 */
export async function optionalSection<T>(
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
    return undefined;
  }
}
