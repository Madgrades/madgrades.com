import type { Term } from "../domain/terms/term.ts";
import { currentLocale, t } from "./i18n.ts";
import { termNameMessages as m } from "./term-name.messages.ts";

// A page names the same 60 or so terms many times over (chart, table,
// citations), and catalogs never change while the server runs.
const names = new Map<string, string>();

/**
 * A term's name in the request's language, such as "Fall 2025" or
 * "2025年秋季". The year is passed as text so it never gets a separator.
 */
export function termName(term: Pick<Term, "season" | "year">): string {
  const key = `${currentLocale()} ${term.season} ${String(term.year)}`;
  let name = names.get(key);
  if (name === undefined) {
    name = t(m.name, { season: term.season, year: String(term.year) });
    names.set(key, name);
  }
  return name;
}
