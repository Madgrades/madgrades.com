import { Code, ConnectError } from "@connectrpc/connect";

/** The wait a rate-limited page asks for when the API names none. */
const defaultRetryAfterSeconds = 5;

/**
 * The seconds to wait when `error` is the API's rate limit
 * (`RESOURCE_EXHAUSTED`), from its `retry-after`; undefined for any other
 * error.
 */
export function rateLimitRetryAfter(error: unknown): number | undefined {
  if (
    !(error instanceof ConnectError) ||
    error.code !== Code.ResourceExhausted
  ) {
    return undefined;
  }
  const seconds = Number(error.metadata.get("retry-after") ?? "");
  return Number.isInteger(seconds) && seconds > 0
    ? seconds
    : defaultRetryAfterSeconds;
}
