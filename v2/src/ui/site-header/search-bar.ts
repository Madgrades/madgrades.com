/** The search page's search, which its header bar shows and keeps. */
export interface SearchBar {
  readonly query: string;
  /** The page's filters and sort, kept by a new search. */
  readonly keep: readonly (readonly [string, string])[];
  /** Only an empty search page focuses the box; otherwise the keyboard would hide the results. */
  readonly autoFocus: boolean;
  readonly compareWith: string | undefined;
}
