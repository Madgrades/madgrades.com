import type { Term } from "../domain/terms/term.ts";
import { t } from "./i18n.ts";
import { termNameMessages as m } from "./term-name.messages.ts";

/**
 * A term's name in the request's language, such as "Fall 2025" or
 * "2025年秋季". The year is passed as text so it never gets a separator.
 */
export function termName(term: Pick<Term, "season" | "year">): string {
  return t(m.name, { season: term.season, year: String(term.year) });
}
