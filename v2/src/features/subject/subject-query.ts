import {
  orderByOf,
  rowsPerPage,
  sortFromUrl,
  type ExploreSort,
  type SortOrder,
} from "../explore/explore-query.ts";

/** A subject page's request: optional term filter, plus paging/sort for markdown. */
export interface SubjectQuery {
  readonly page: number;
  readonly sort: ExploreSort;
  readonly order: SortOrder;
  readonly termCode?: number | undefined;
}

function parseTermCode(raw: string | null): number | undefined {
  if (raw === null || !/^\d{3,4}$/.test(raw)) {
    return undefined;
  }
  return Number(raw);
}

/** Parses a subject page URL's parameters. */
export function subjectQueryFromUrl(params: URLSearchParams): SubjectQuery {
  const termCode = parseTermCode(params.get("term"));
  const base = sortFromUrl(params);
  return termCode === undefined ? base : { ...base, termCode };
}

/** The subject page method's paging and order for `query`. */
export function subjectPageRequest(query: SubjectQuery): {
  orderBy: string;
  offset: number;
  pageSize: number;
} {
  return {
    orderBy: orderByOf(query.sort, query.order),
    offset: (query.page - 1) * rowsPerPage,
    pageSize: rowsPerPage,
  };
}
