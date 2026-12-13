import {
  isLevelBucket,
  levelBuckets,
  type LevelBucket,
  type RegularSeason,
} from "../../domain/subject/subject-catalog.ts";
import {
  applyTimeframeParams,
  type Timeframe,
} from "../../domain/terms/timeframe.ts";
import {
  orderByOf,
  rowsPerPage,
  sortFromUrl,
  type ExploreSort,
  type SortOrder,
} from "../explore/explore-query.ts";

/** Optional baseline overlay on a subject page's grade chart. */
export type SubjectBaseline = "5y" | "all";

/** A subject page's request: optional level/term filters, baseline overlay, plus paging/sort for markdown. */
export interface SubjectQuery {
  readonly page: number;
  readonly sort: ExploreSort;
  readonly order: SortOrder;
  readonly termCode?: number | undefined;
  readonly season?: RegularSeason | undefined;
  readonly levels: readonly LevelBucket[];
  readonly baseline?: SubjectBaseline | undefined;
  /** The list narrowed to "Where to start", in its ranked order (`start=1`). */
  readonly start: boolean;
}

function parseSeason(raw: string | null): RegularSeason | undefined {
  return raw === "fall" || raw === "spring" ? raw : undefined;
}

function parseBaseline(raw: string | null): SubjectBaseline | undefined {
  return raw === "5y" || raw === "all" ? raw : undefined;
}

function parseTermCode(raw: string | null): number | undefined {
  if (raw === null || !/^\d{3,4}$/.test(raw)) {
    return undefined;
  }
  return Number(raw);
}

function parseLevelToken(raw: string): LevelBucket | undefined {
  const trimmed = raw.trim();
  if (trimmed === "600") {
    return "600+";
  }
  return isLevelBucket(trimmed) ? trimmed : undefined;
}

function parseLevels(params: URLSearchParams): readonly LevelBucket[] {
  const present = new Set<LevelBucket>();
  for (const raw of params.getAll("levels")) {
    for (const token of raw.split(",")) {
      const bucket = parseLevelToken(token);
      if (bucket !== undefined) {
        present.add(bucket);
      }
    }
  }
  return levelBuckets.filter((bucket) => present.has(bucket));
}

function levelParamToken(bucket: LevelBucket): string {
  return bucket === "600+" ? "600" : bucket;
}

/** Parses a subject page URL's parameters. */
export function subjectQueryFromUrl(params: URLSearchParams): SubjectQuery {
  const termCode = parseTermCode(params.get("term"));
  const season =
    termCode === undefined ? parseSeason(params.get("season")) : undefined;
  const levels = parseLevels(params);
  const baseline = parseBaseline(params.get("baseline"));
  return {
    ...sortFromUrl(params),
    levels,
    start: params.get("start") === "1",
    ...(termCode === undefined ? {} : { termCode }),
    ...(season === undefined ? {} : { season }),
    ...(baseline === undefined ? {} : { baseline }),
  };
}

/** Toggles `target` in `selected` and returns levels in bulletin order. */
export function toggleLevel(
  selected: readonly LevelBucket[],
  target: LevelBucket,
): readonly LevelBucket[] {
  const next = new Set(selected);
  if (next.has(target)) {
    next.delete(target);
  } else {
    next.add(target);
  }
  return levelBuckets.filter((bucket) => next.has(bucket));
}

/** Builds a subject page URL for the given level and term filter combination. */
export function subjectFilterHref(
  baseUrl: string,
  filter: {
    readonly levels?: readonly LevelBucket[] | undefined;
    readonly termCode?: number | undefined;
    readonly season?: RegularSeason | undefined;
    readonly timeframe?: Timeframe | undefined;
    readonly timeframeParams?: Readonly<Record<string, string>> | undefined;
    readonly baseline?: SubjectBaseline | undefined;
    /** "Where to start" stands alone, so it drops the level and term filters. */
    readonly start?: boolean | undefined;
    readonly hash?: string | undefined;
  },
): string {
  const parts: string[] = [];
  if (filter.start === true) {
    parts.push("start=1");
  }
  if (
    filter.start !== true &&
    filter.levels !== undefined &&
    filter.levels.length > 0
  ) {
    const selected = new Set(filter.levels);
    const ordered = levelBuckets
      .filter((bucket) => selected.has(bucket))
      .map(levelParamToken);
    if (ordered.length > 0) {
      parts.push(`levels=${ordered.join(",")}`);
    }
  }
  if (filter.start === true) {
    // No term or season beside it.
  } else if (filter.termCode !== undefined) {
    parts.push(`term=${filter.termCode}`);
  } else if (filter.season !== undefined) {
    parts.push(`season=${filter.season}`);
  }
  if (filter.timeframeParams !== undefined) {
    const tfParams = new URLSearchParams(filter.timeframeParams);
    const tfQuery = tfParams.toString();
    if (tfQuery !== "") {
      parts.push(tfQuery);
    }
  } else if (filter.timeframe !== undefined) {
    const tfParams = new URLSearchParams();
    applyTimeframeParams(tfParams, filter.timeframe);
    const tfQuery = tfParams.toString();
    if (tfQuery !== "") {
      parts.push(tfQuery);
    }
  }
  if (filter.baseline !== undefined) {
    parts.push(`baseline=${filter.baseline}`);
  }
  const href = parts.length === 0 ? baseUrl : `${baseUrl}?${parts.join("&")}`;
  return filter.hash !== undefined && filter.hash !== ""
    ? `${href}#${filter.hash}`
    : href;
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
