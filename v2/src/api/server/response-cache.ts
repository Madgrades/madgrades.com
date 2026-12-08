/**
 * An in-memory cache of API responses, keyed by the API's data version, so a
 * new course-db release (about twice a year) empties it. It holds promises,
 * so concurrent requests for the same thing share one call, and drops a
 * failed call so the next request retries. Least recently used entries go
 * first past `maxEntries`.
 */
export class ResponseCache {
  readonly #maxEntries: number;
  #version: string | undefined;
  readonly #entries = new Map<string, Promise<unknown>>();

  constructor(maxEntries: number) {
    this.#maxEntries = maxEntries;
  }

  /**
   * The cached value for `key` in `version`, or what `load` returns. An
   * undefined version means the first GetVersion has not answered yet:
   * what loads meanwhile is kept under the version it answers, since that
   * is the release it was loaded from.
   */
  get<T>(
    version: string | undefined,
    key: string,
    load: () => Promise<T>,
  ): Promise<T> {
    if (version !== undefined && version !== this.#version) {
      if (this.#version !== undefined) {
        this.#entries.clear();
      }
      this.#version = version;
    }
    const hit = this.#entries.get(key);
    if (hit !== undefined) {
      this.#entries.delete(key);
      this.#entries.set(key, hit);
      return hit as Promise<T>;
    }
    const value = load();
    this.#entries.set(key, value);
    value.catch(() => {
      if (this.#entries.get(key) === value) {
        this.#entries.delete(key);
      }
    });
    while (this.#entries.size > this.#maxEntries) {
      const oldest = this.#entries.keys().next().value;
      if (oldest === undefined) {
        break;
      }
      this.#entries.delete(oldest);
    }
    return value;
  }

  get size(): number {
    return this.#entries.size;
  }
}
