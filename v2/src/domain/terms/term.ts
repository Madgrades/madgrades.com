/** A term's season. UW-Madison's term codes end in 2, 4 or 6 for these. */
export type Season = "fall" | "spring" | "summer";

/**
 * A term, such as Fall 2024: its registrar code (1252), its season, and the
 * name the API gives it, which is what pages show.
 */
export interface Term {
  readonly code: number;
  readonly season: Season;
  readonly year: number;
  readonly label: string;
}

/** Orders terms oldest first; codes sort in the order terms happened. */
export function byCode(a: { code: number }, b: { code: number }): number {
  return a.code - b.code;
}

/** The term code in a resource name such as `terms/1252`, or undefined. */
export function termCodeOf(name: string): number | undefined {
  const match = /^terms\/(\d{3,4})$/.exec(name);
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

/**
 * Decodes a UW-Madison registrar term code (e.g. `1244` -> Spring 2024,
 * `1252` -> Fall 2024) when a selected term is not in the graded term list.
 */
export function termFromCode(code: number): Term | undefined {
  if (!Number.isInteger(code) || code < 100 || code > 9999) {
    return undefined;
  }
  const digit = code % 10;
  const academicYearEnd = 1900 + Math.floor(code / 10);
  if (digit === 2) {
    const year = academicYearEnd - 1;
    return { code, season: "fall", year, label: `Fall ${String(year)}` };
  }
  if (digit === 4) {
    return {
      code,
      season: "spring",
      year: academicYearEnd,
      label: `Spring ${String(academicYearEnd)}`,
    };
  }
  if (digit === 6) {
    return {
      code,
      season: "summer",
      year: academicYearEnd,
      label: `Summer ${String(academicYearEnd)}`,
    };
  }
  return undefined;
}
