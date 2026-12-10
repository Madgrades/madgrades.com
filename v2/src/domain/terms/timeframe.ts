/** Cookie storing the visitor's preferred site-wide timeframe preset. */
export const timeframeCookie = "mg_range";

/** CustomEvent name dispatched by client islands to update popover availability. */
export const timeframeAvailabilityEvent = "mg:timeframe-availability";

/** Keep the timeframe cookie for a year, matching the language cookie. */
export const timeframeCookieMaxAge = 60 * 60 * 24 * 365;

/** Minimum GPA difference between all-time and 5-year GPA to surface a drift hint. */
export const gpaDriftThreshold = 0.15;

export const timeframePresets = ["all", "5y", "10y"] as const;

export type TimeframePreset = (typeof timeframePresets)[number];

/** A course page's active timeframe: a preset or a custom inclusive term range. */
export type Timeframe =
  | { readonly kind: "preset"; readonly preset: TimeframePreset }
  | {
      readonly kind: "custom";
      readonly fromCode: number;
      readonly toCode: number;
    };

/** Inclusive UW-Madison term code bounds. */
export interface TermBounds {
  readonly minCode: number;
  readonly maxCode: number;
}

/** Which preset timeframes have graded data on the current page. */
export interface TimeframeAvailability {
  readonly has5y: boolean;
  readonly has10y: boolean;
}

export const allTimeframesAvailable: TimeframeAvailability = {
  has5y: true,
  has10y: true,
};

/** Where the resolved timeframe came from, for URL/cookie precedence. */
export type TimeframeSource = "url" | "cookie" | "default";

export interface ResolvedTimeframe {
  readonly timeframe: Timeframe;
  readonly source: TimeframeSource;
}

export const defaultTimeframe: Timeframe = { kind: "preset", preset: "all" };

/** Parses a preset string (`all`, `5y`, `10y`), or undefined. */
export function parseTimeframePreset(
  raw: string | null | undefined,
): TimeframePreset | undefined {
  if (raw === "all" || raw === "5y" || raw === "10y") {
    return raw;
  }
  return undefined;
}

/** Parses a 3-to-4 digit positive UW-Madison term code, or undefined. */
export function parseTermCodeParam(
  raw: string | null | undefined,
): number | undefined {
  if (raw === null || raw === undefined) {
    return undefined;
  }
  const trimmed = raw.trim();
  if (!/^\d{3,4}$/.test(trimmed)) {
    return undefined;
  }
  const code = Number(trimmed);
  return Number.isInteger(code) && code > 0 ? code : undefined;
}

/**
 * Resolves the active timeframe with strict precedence:
 *   1. Explicit URL params (`?from=...&to=...`, `?range=all|5y|10y`, or `?termCode=...`)
 *   2. SSR cookie (`mg_range=all|5y|10y`)
 *   3. Site default (`all`)
 *
 * Explicit URL params never overwrite the viewer's cookie on read.
 */
export function resolveTimeframe(
  params: URLSearchParams,
  cookieValue: string | undefined,
): ResolvedTimeframe {
  const fromCode = parseTermCodeParam(params.get("from"));
  const toCode = parseTermCodeParam(params.get("to"));
  if (fromCode !== undefined && toCode !== undefined) {
    return {
      timeframe: {
        kind: "custom",
        fromCode: Math.min(fromCode, toCode),
        toCode: Math.max(fromCode, toCode),
      },
      source: "url",
    };
  }

  const urlPreset = parseTimeframePreset(params.get("range"));
  if (urlPreset !== undefined) {
    return {
      timeframe: { kind: "preset", preset: urlPreset },
      source: "url",
    };
  }

  if (parseTermCodeParam(params.get("termCode")) !== undefined) {
    return {
      timeframe: defaultTimeframe,
      source: "url",
    };
  }

  const cookiePreset = parseTimeframePreset(cookieValue);
  if (cookiePreset !== undefined) {
    return {
      timeframe: { kind: "preset", preset: cookiePreset },
      source: "cookie",
    };
  }

  return {
    timeframe: defaultTimeframe,
    source: "default",
  };
}

/**
 * Converts a timeframe into inclusive term code bounds anchored to the
 * catalog's latest graded term (not wall-clock date).
 *
 * UW-Madison term codes increment by 10 per academic year (e.g. Fall 2021 is
 * 1222, Spring 2026 is 1264), so `anchorTermCode - years * 10 + 1` through
 * `anchorTermCode` spans exactly `years` full years of fall, spring, and
 * summer terms.
 */
export function timeframeBounds(
  timeframe: Timeframe,
  anchorTermCode: number | undefined,
): TermBounds | undefined {
  if (timeframe.kind === "custom") {
    return { minCode: timeframe.fromCode, maxCode: timeframe.toCode };
  }
  if (timeframe.preset === "all") {
    return undefined;
  }
  if (anchorTermCode === undefined) {
    return undefined;
  }
  const years = timeframe.preset === "5y" ? 5 : 10;
  return {
    minCode: anchorTermCode - years * 10 + 1,
    maxCode: anchorTermCode,
  };
}

/** Whether `termCode` falls inside `bounds` (unbounded means all terms). */
export function isTermInBounds(
  termCode: number,
  bounds: TermBounds | undefined,
): boolean {
  if (bounds === undefined) {
    return true;
  }
  return termCode >= bounds.minCode && termCode <= bounds.maxCode;
}

/** True when `timeframe` narrows the course beyond all-time. */
export function isScopedTimeframe(timeframe: Timeframe): boolean {
  return timeframe.kind === "custom" || timeframe.preset !== "all";
}

/**
 * Writes `timeframe` onto `params`, clearing any conflicting timeframe params.
 * When `omitDefaultAll` is true (the default), `all` leaves `params` clean
 * unless a non-default cookie would otherwise take over.
 */
export function applyTimeframeParams(
  params: URLSearchParams,
  timeframe: Timeframe,
  options?: { readonly includeExplicitAll?: boolean },
): void {
  params.delete("range");
  params.delete("from");
  params.delete("to");
  if (timeframe.kind === "custom") {
    params.set("from", String(timeframe.fromCode));
    params.set("to", String(timeframe.toCode));
    return;
  }
  if (timeframe.preset !== "all" || options?.includeExplicitAll === true) {
    params.set("range", timeframe.preset);
  }
}

/**
 * Returns the explicit URL timeframe override (`?from=&to=` or `?range=all|5y|10y`)
 * present in `params`, or undefined when the URL carries no timeframe override.
 */
export function explicitUrlTimeframe(
  params: URLSearchParams,
): Timeframe | undefined {
  const fromCode = parseTermCodeParam(params.get("from"));
  const toCode = parseTermCodeParam(params.get("to"));
  if (fromCode !== undefined && toCode !== undefined) {
    return {
      kind: "custom",
      fromCode: Math.min(fromCode, toCode),
      toCode: Math.max(fromCode, toCode),
    };
  }
  const urlPreset = parseTimeframePreset(params.get("range"));
  if (urlPreset !== undefined) {
    return { kind: "preset", preset: urlPreset };
  }
  return undefined;
}

/**
 * Returns query parameters that preserve an explicit URL timeframe override
 * (including `?range=all` when present on `currentParams`) across in-page links.
 * Cookie-driven and default timeframes stay out of in-page URLs.
 */
export function timeframeQueryParams(
  resolved: ResolvedTimeframe,
  currentParams: URLSearchParams,
): Readonly<Record<string, string>> {
  const explicit = explicitUrlTimeframe(currentParams);
  const toPreserve =
    explicit ??
    (resolved.source === "url" && isScopedTimeframe(resolved.timeframe)
      ? resolved.timeframe
      : undefined);
  if (toPreserve === undefined) {
    return {};
  }
  const params = new URLSearchParams();
  applyTimeframeParams(params, toPreserve, { includeExplicitAll: true });
  return Object.fromEntries(params.entries());
}

/**
 * Computes whether `5y` and `10y` presets have at least one graded term in
 * `gradedTermCodes` relative to `anchorTermCode`.
 */
export function timeframeAvailability(
  gradedTermCodes: readonly number[],
  anchorTermCode: number | undefined,
): TimeframeAvailability {
  const bounds5y = timeframeBounds(
    { kind: "preset", preset: "5y" },
    anchorTermCode,
  );
  const bounds10y = timeframeBounds(
    { kind: "preset", preset: "10y" },
    anchorTermCode,
  );
  let has5y = false;
  let has10y = false;
  for (const code of gradedTermCodes) {
    if (!has5y && isTermInBounds(code, bounds5y)) {
      has5y = true;
    }
    if (!has10y && isTermInBounds(code, bounds10y)) {
      has10y = true;
    }
    if (has5y && has10y) {
      break;
    }
  }
  return { has5y, has10y };
}
