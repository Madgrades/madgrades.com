import {
  orderByOf,
  rowsPerPage,
  sortFromUrl,
  type ExploreSort,
  type SortOrder,
} from "../explore/explore-query.ts";

/** A subject page's request: its course table's page, sort and order. */
export interface SubjectQuery {
  readonly page: number;
  readonly sort: ExploreSort;
  readonly order: SortOrder;
}

/** Parses a subject page URL's parameters, as the explore table reads them. */
export function subjectQueryFromUrl(params: URLSearchParams): SubjectQuery {
  return sortFromUrl(params);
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
