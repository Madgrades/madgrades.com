/** Whether a response's API calls came from the site's in-memory cache. */
export type ApiCacheStatus = "none" | "hit" | "miss" | "partial";

/**
 * The API calls one request made, for its `Server-Timing` header: how long
 * the page waited on them, from the first call's start to the last one's
 * end (calls in parallel overlap), and whether the in-memory cache answered
 * them. A call that joins another request's call in flight counts as a hit.
 */
export class ApiTiming {
  readonly #now: () => number;
  #first: number | undefined;
  #last: number | undefined;
  #hits = 0;
  #misses = 0;

  /** `now` is a monotonic clock in milliseconds. */
  constructor(now: () => number = () => performance.now()) {
    this.#now = now;
  }

  /** Times `call`, which the cache answered unless it calls `missed`. */
  async record<T>(call: (missed: () => void) => Promise<T>): Promise<T> {
    const start = this.#now();
    this.#first = Math.min(this.#first ?? start, start);
    const loaded = { missed: false };
    try {
      return await call(() => {
        loaded.missed = true;
      });
    } finally {
      const end = this.#now();
      this.#last = Math.max(this.#last ?? end, end);
      if (loaded.missed) {
        this.#misses += 1;
      } else {
        this.#hits += 1;
      }
    }
  }

  get cacheStatus(): ApiCacheStatus {
    if (this.#misses === 0) {
      return this.#hits === 0 ? "none" : "hit";
    }
    return this.#hits === 0 ? "miss" : "partial";
  }

  /** Milliseconds the page waited on the API, 0 without calls. */
  get durationMs(): number {
    return this.#first === undefined || this.#last === undefined
      ? 0
      : this.#last - this.#first;
  }

  /** How many calls the request made. */
  get calls(): number {
    return this.#hits + this.#misses;
  }
}

/**
 * The `Server-Timing` value for a response that took `totalMs` to render
 * (its headers, not the streamed body) and made `api`'s calls.
 */
export function serverTiming(totalMs: number, api: ApiTiming): string {
  const ms = (value: number) => value.toFixed(1);
  return [
    `render;dur=${ms(totalMs)}`,
    `api;dur=${ms(api.durationMs)};desc="${String(api.calls)} calls"`,
    `api-cache;desc=${api.cacheStatus}`,
  ].join(", ");
}
