import { setTimeout as sleep } from "node:timers/promises";

/** How long to wait before each new try, in milliseconds. */
const waits = [300, 1000];

/** No new try after this long: the host is down or slow, not dropping one. */
const retryWithin = 5000;

/** Whether an answer can be different a moment later. */
const isPassing = (status: number): boolean => status === 429 || status >= 500;

/**
 * Fetches a file of madgrades-pdf-archive, trying twice more after a network
 * error, a 429 or a 5xx: GitHub's file host drops a request now and then, and
 * each one would be a student's failed download. The last answer or error is
 * the caller's, and a slow failure isn't tried again.
 */
export async function fetchArchived(
  url: string,
  init: RequestInit,
  fetchFn: typeof fetch,
  wait: (milliseconds: number) => Promise<unknown> = sleep,
  now: () => number = Date.now,
): Promise<Response> {
  const start = now();
  const isLate = () => now() - start > retryWithin;
  for (const milliseconds of waits) {
    try {
      const response = await fetchFn(url, init);
      if (!isPassing(response.status) || isLate()) {
        return response;
      }
      await response.body?.cancel();
    } catch (error) {
      if (isLate()) {
        throw error;
      }
    }
    await wait(milliseconds);
  }
  return fetchFn(url, init);
}
