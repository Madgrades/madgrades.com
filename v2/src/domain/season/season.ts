/** Active seasonal ambiance modes shown during configured calendar windows. */
export type ActiveSeason = "winter" | "spring" | "new-year";

/** The resolved seasonal ambiance state for a page render. */
export type Season = ActiveSeason | "none";

/**
 * Parses an explicit `?season=` preview override. Returns `undefined` when
 * omitted or unrecognized so callers fall back to the calendar window.
 */
export function parseSeasonOverride(
  value: string | null | undefined,
): Season | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  const normalized = value.trim().toLowerCase();
  if (
    normalized === "winter" ||
    normalized === "spring" ||
    normalized === "new-year"
  ) {
    return normalized;
  }
  if (normalized === "off" || normalized === "none") {
    return "none";
  }
  return undefined;
}

/**
 * Resolves the calendar seasonal window for a UTC date:
 * - `new-year`: Dec 31 through Jan 3
 * - `winter`: Dec 1 through Feb 28/29 (outside the New Year window)
 * - `spring`: Apr 1 through May 15
 * - `none`: rest of the year
 */
export function seasonForDate(date: Date): Season {
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();

  if ((month === 12 && day === 31) || (month === 1 && day <= 3)) {
    return "new-year";
  }
  if (month === 12 || month === 1 || month === 2) {
    return "winter";
  }
  if (month === 4 || (month === 5 && day <= 15)) {
    return "spring";
  }
  return "none";
}

/** Resolves the active season, honoring a valid `?season=` override first. */
export function resolveSeason(date: Date, override?: string | null): Season {
  return parseSeasonOverride(override) ?? seasonForDate(date);
}

/**
 * Whether a season's ambiance starts on for a visitor who has not chosen.
 * Winter snow follows the `SNOWFALL_DEFAULT_ON` server switch (off until the
 * first real snowfall in Madison); spring petals and New Year confetti are
 * always on. A `?season=` preview starts on so the effect can be seen.
 */
export function ambianceDefaultOn(
  season: Season,
  options: { readonly snowfallDefaultOn: boolean; readonly previewed: boolean },
): boolean {
  if (season === "none") {
    return false;
  }
  if (season === "winter") {
    return options.snowfallDefaultOn || options.previewed;
  }
  return true;
}

/** A visitor's explicit footer choice, or `null` when they have not chosen. */
export type AmbiancePreference = "on" | "off" | null;

/**
 * Parses the stored footer choice: "1" is off (the original opt-out value),
 * "0" is on, and anything else is no choice.
 */
export function parseAmbiancePreference(
  raw: string | null,
): AmbiancePreference {
  if (raw === "1") {
    return "off";
  }
  if (raw === "0") {
    return "on";
  }
  return null;
}

/** The visitor's explicit choice wins; otherwise the season's default. */
export function ambianceActive(
  preference: AmbiancePreference,
  defaultOn: boolean,
): boolean {
  return preference === null ? defaultOn : preference === "on";
}
