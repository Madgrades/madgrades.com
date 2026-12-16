/**
 * Detects whether Madison, WI has seen its first snowfall of the current
 * winter season, cached in memory on the server.
 *
 * Uses Open-Meteo's free no-key forecast endpoint with 92 past days of daily
 * snowfall sums plus current snowfall:
 * - Never blocks page rendering: reads return synchronously from cache and
 *   trigger a background refresh when stale.
 * - Survives restarts without a database: the first refresh after a restart
 *   checks completed days back to Nov 1 of the current winter season.
 * - Latches true for the rest of the winter once snow is observed (live or
 *   on a completed day >= 0.5 cm), stopping further polls until next winter.
 */
import { seasonForDate } from "../../domain/season/season.ts";

/** UW-Madison campus coordinates (Bascom Hall). */
const madisonSnowUrl =
  "https://api.open-meteo.com/v1/forecast?latitude=43.0731&longitude=-89.4012&current=snowfall&daily=snowfall_sum&past_days=92&forecast_days=1&timezone=America%2FChicago";

/** Completed-day threshold in cm (~0.2 in) to ignore model noise. */
const completedDayMinCm = 0.5;
const pollTtlMs = 30 * 60_000;
const retryTtlMs = 5 * 60_000;
const timeoutMs = 2_000;

/**
 * The winter season start year for a UTC date during the Dec 1 - Feb 28/29
 * winter window, e.g. `2026` for both Dec 2026 and Jan/Feb 2027. Returns
 * `undefined` outside winter so no weather checks run in spring/summer/fall.
 */
export function winterSeasonStartYear(date: Date): number | undefined {
  if (seasonForDate(date) !== "winter") {
    return undefined;
  }
  const month = date.getUTCMonth() + 1;
  const year = date.getUTCFullYear();
  return month === 12 ? year : year - 1;
}

/**
 * Parses Open-Meteo's response and reports whether Madison has had real snow
 * in the winter starting in `seasonStartYear`: either live snowfall right now
 * (`current.snowfall > 0`) or a completed day on or after `Nov 1` of that
 * season with at least `0.5 cm` of snow.
 */
export function snowSeenFromResponse(
  body: unknown,
  seasonStartYear: number,
): boolean {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const data = body as {
    current?: { time?: unknown; snowfall?: unknown };
    daily?: { time?: unknown; snowfall_sum?: unknown };
  };
  const currentSnow = data.current?.snowfall;
  if (typeof currentSnow === "number" && currentSnow > 0) {
    return true;
  }
  const currentTime = data.current?.time;
  const currentDate =
    typeof currentTime === "string" ? currentTime.slice(0, 10) : undefined;
  const rawTimes = data.daily?.time;
  const rawSums = data.daily?.snowfall_sum;
  if (!Array.isArray(rawTimes) || !Array.isArray(rawSums)) {
    return false;
  }
  const times: readonly unknown[] = rawTimes;
  const sums: readonly unknown[] = rawSums;
  const seasonStart = `${String(seasonStartYear)}-11-01`;
  const count = Math.min(times.length, sums.length);
  for (let i = 0; i < count; i++) {
    const day = times[i];
    const cm = sums[i];
    if (typeof day !== "string" || typeof cm !== "number") {
      continue;
    }
    if (day < seasonStart) {
      continue;
    }
    // Exclude today's daily total (which includes future forecast hours);
    // live snow today is handled by current.snowfall above.
    if (currentDate !== undefined && day >= currentDate) {
      continue;
    }
    if (cm >= completedDayMinCm) {
      return true;
    }
  }
  return false;
}

interface CacheState {
  seasonStartYear: number;
  snowed: boolean;
  checkedAt: number;
  ttl: number;
  inFlight: boolean;
}

export interface SnowLatch {
  readonly hasSnowed: (now: Date) => boolean;
}

/** Creates an in-memory Madison first-snow latch with an injectable fetcher. */
export function createMadisonSnowLatch(
  fetchImpl: typeof fetch = fetch,
  enabled = true,
): SnowLatch {
  let state: CacheState | undefined;

  function refresh(seasonStartYear: number, nowMs: number): void {
    const current: CacheState =
      state?.seasonStartYear === seasonStartYear
        ? state
        : {
            seasonStartYear,
            snowed: false,
            checkedAt: nowMs,
            ttl: pollTtlMs,
            inFlight: false,
          };
    if (current.inFlight) {
      return;
    }
    current.inFlight = true;
    current.checkedAt = nowMs;
    state = current;

    void fetchImpl(madisonSnowUrl, { signal: AbortSignal.timeout(timeoutMs) })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${String(response.status)}`);
        }
        return response.json() as Promise<unknown>;
      })
      .then((body) => {
        if (state?.seasonStartYear !== seasonStartYear) {
          return;
        }
        if (snowSeenFromResponse(body, seasonStartYear)) {
          state.snowed = true;
        }
        state.ttl = pollTtlMs;
        state.inFlight = false;
      })
      .catch(() => {
        if (state?.seasonStartYear !== seasonStartYear) {
          return;
        }
        state.ttl = retryTtlMs;
        state.inFlight = false;
      });
  }

  return {
    hasSnowed(now: Date): boolean {
      if (!enabled) {
        return false;
      }
      const seasonStartYear = winterSeasonStartYear(now);
      if (seasonStartYear === undefined) {
        return false;
      }
      if (state?.seasonStartYear === seasonStartYear && state.snowed) {
        return true;
      }
      const nowMs = now.getTime();
      if (
        state?.seasonStartYear !== seasonStartYear ||
        nowMs - state.checkedAt >= state.ttl
      ) {
        refresh(seasonStartYear, nowMs);
      }
      return state?.seasonStartYear === seasonStartYear && state.snowed;
    },
  };
}

// Hermetic E2E runs and Vitest never call the live weather API.
const liveWeatherEnabled =
  process.env.E2E_HERMETIC !== "true" && process.env.VITEST === undefined;

const defaultLatch = createMadisonSnowLatch(fetch, liveWeatherEnabled);

/**
 * Whether Madison has had its first snowfall of the current winter season.
 * Returns synchronously from memory; triggers a background refresh when stale.
 */
export function madisonHasSnowed(now: Date): boolean {
  return defaultLatch.hasSnowed(now);
}
