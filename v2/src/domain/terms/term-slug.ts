import type { Season, Term } from "./term.ts";

const seasons = new Set<string>(["fall", "spring", "summer"]);

/** A term's URL slug, such as `spring-2026` or `fall-1996`. */
export function termSlug(term: Pick<Term, "season" | "year">): string {
  return `${term.season}-${String(term.year)}`;
}

/** A term's canonical almanac path, such as `/terms/spring-2026`. */
export function termPath(term: Pick<Term, "season" | "year">): string {
  return `/terms/${termSlug(term)}`;
}

/** Parses a slug such as `spring-2026` (case-insensitive) into season and year. */
export function parseTermSlug(
  slug: string,
): { readonly season: Season; readonly year: number } | undefined {
  const match = /^([a-z]+)-(\d{4})$/i.exec(slug.trim());
  if (match?.[1] === undefined || match[2] === undefined) {
    return undefined;
  }
  const season = match[1].toLowerCase();
  if (!seasons.has(season)) {
    return undefined;
  }
  const year = Number(match[2]);
  if (!Number.isInteger(year) || year < 1900 || year > 2200) {
    return undefined;
  }
  return { season: season as Season, year };
}

/**
 * Resolves a `/terms/<param>` segment to a known term. Accepts either a
 * season-year slug (`spring-2026`) or a numeric registrar term code (`1264`),
 * marking non-canonical inputs so the route can redirect cleanly.
 */
export function findTermByParam(
  terms: ReadonlyMap<number, Term>,
  param: string,
): { readonly term: Term; readonly canonical: boolean } | undefined {
  const trimmed = param.trim();
  if (/^\d{3,4}$/.test(trimmed)) {
    const byCode = terms.get(Number(trimmed));
    return byCode === undefined ? undefined : { term: byCode, canonical: false };
  }
  const parsed = parseTermSlug(trimmed);
  if (parsed === undefined) {
    return undefined;
  }
  for (const term of terms.values()) {
    if (term.season === parsed.season && term.year === parsed.year) {
      return { term, canonical: trimmed === termSlug(term) };
    }
  }
  return undefined;
}

/**
 * The starting calendar year of UW-Madison's academic year for `term`.
 * Fall 2025, Spring 2026 and Summer 2026 all belong to 2025-2026 (start 2025).
 */
export function academicYearStart(term: Pick<Term, "season" | "year">): number {
  return term.season === "fall" ? term.year : term.year - 1;
}

/** Academic year label such as `2025-2026`. */
export function academicYearLabel(startYear: number): string {
  return `${String(startYear)}-${String(startYear + 1)}`;
}
