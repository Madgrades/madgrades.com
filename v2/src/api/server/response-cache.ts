/** One data version's entries. */
interface Generation {
  version: string | undefined;
  readonly entries: Map<string, Promise<unknown>>;
}

/**
 * An in-memory cache of API responses, keyed by the API's data version, so a
 * new course-db release empties it (on `promote`). It holds promises, so concurrent requests
 * for the same thing share one call, and drops a failed call so the next
 * request retries. Least recently used entries go first past `maxEntries`.
 *
 * A new version can be filled before visitors move to it: `prepare` starts
 * an empty generation for it beside the one visitors use, and `promote`
 * makes it the one they use and drops the old (src/api/server/cache-warmup.ts).
 */
export class ResponseCache {
  readonly #maxEntries: number;
  #current: Generation = { version: undefined, entries: new Map() };
  #next: Generation | undefined;

  constructor(maxEntries: number) {
    this.#maxEntries = maxEntries;
  }

  /**
   * The cached value for `key` in `version`, or what `load` returns. An
   * undefined version means the first GetVersion has not answered yet:
   * what loads meanwhile is kept under the version it answers, since that
   * is the release it was loaded from. A version that is neither the
   * current nor the prepared one, such as a warm-up render still running
   * after its release was replaced, is loaded but not kept, so it can't
   * empty the generations in use (`promote` alone moves to a new one).
   */
  get<T>(
    version: string | undefined,
    key: string,
    load: () => Promise<T>,
  ): Promise<T> {
    const generation = this.#generation(version);
    if (generation === undefined) {
      return load();
    }
    const entries = generation.entries;
    const hit = entries.get(key);
    if (hit !== undefined) {
      entries.delete(key);
      entries.set(key, hit);
      return hit as Promise<T>;
    }
    const value = load();
    entries.set(key, value);
    value.catch(() => {
      if (entries.get(key) === value) {
        entries.delete(key);
      }
    });
    while (entries.size > this.#maxEntries) {
      const oldest = entries.keys().next().value;
      if (oldest === undefined) {
        break;
      }
      entries.delete(oldest);
    }
    return value;
  }

  /** Starts an empty generation for `version`, beside the current one. */
  prepare(version: string): void {
    if (version !== this.#current.version && version !== this.#next?.version) {
      this.#next = { version, entries: new Map() };
    }
  }

  /**
   * Makes `version` the current generation, keeping what `prepare` and
   * the gets since loaded for it, and drops the one before.
   */
  promote(version: string): void {
    if (this.#current.version === undefined) {
      // What loaded before the first version is from this one.
      this.#current.version = version;
    }
    if (version === this.#current.version) {
      return;
    }
    this.#current =
      this.#next?.version === version
        ? this.#next
        : { version, entries: new Map() };
    this.#next = undefined;
  }

  #generation(version: string | undefined): Generation | undefined {
    if (version === undefined || version === this.#current.version) {
      return this.#current;
    }
    if (this.#current.version === undefined) {
      this.#current.version = version;
      return this.#current;
    }
    return version === this.#next?.version ? this.#next : undefined;
  }

  get size(): number {
    return this.#current.entries.size + (this.#next?.entries.size ?? 0);
  }
}
