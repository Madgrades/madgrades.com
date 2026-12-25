import type { VisitorApi } from "../../api/server/madgrades-api.ts";
import type { SearchView } from "../../domain/listing/list-views.ts";
import type { MajorMatches, MajorSummary } from "../../domain/program/major.ts";
import { matchRows, prepareRows } from "../../domain/text-match/text-match.ts";
import type { SearchQuery } from "./search-query.ts";

/**
 * The majors the words name, or undefined when none do. They are extras: if
 * the API can't say, the search shows without them.
 */
async function majorsFor(
  api: Pick<VisitorApi, "suggest">,
  words: string,
): Promise<MajorMatches | undefined> {
  try {
    return (await api.suggest(words)).majors;
  } catch {
    // Extras only; the courses still show.
    return undefined;
  }
}

/**
 * A page of search results with the majors its corrected words name, since
 * the API matches majors on the words as typed.
 */
export async function withCorrectedMajors(
  api: Pick<VisitorApi, "suggest">,
  results: SearchView | undefined,
  query: Pick<SearchQuery, "page" | "compareWith">,
): Promise<SearchView | undefined> {
  return results?.correctedQuery === undefined ||
    results.majors !== undefined ||
    query.page !== 1 ||
    query.compareWith !== undefined
    ? results
    : { ...results, majors: await majorsFor(api, results.correctedQuery) };
}

/** Whether every word is a word of one major's name, give or take a typo. */
function nearAMajor(query: string, majors: readonly MajorSummary[]): boolean {
  return matchRows(
    prepareRows(majors.map((major) => [major.name])),
    query,
  ).some((match) => match !== undefined);
}

/**
 * The majors a misspelled query names once search corrects it, for the search
 * box, whose answer doesn't say what it corrected. Only a query near a
 * major's name asks search, so most typing costs no second call, and only
 * search's own correction counts: "Chen" is a name, not a typo of "Chem".
 */
export async function majorsForMisspelled(
  api: Pick<VisitorApi, "suggest" | "majors" | "searchPage">,
  query: string,
): Promise<MajorMatches | undefined> {
  try {
    if (!nearAMajor(query, await api.majors())) {
      return undefined;
    }
    const { correctedQuery } = await api.searchPage({
      query,
      subjects: [],
      instructors: [],
      sort: "relevance",
      page: 1,
      compareWith: undefined,
    });
    return correctedQuery === undefined
      ? undefined
      : await majorsFor(api, correctedQuery);
  } catch {
    // Extras only; the other suggestions still show.
    return undefined;
  }
}
