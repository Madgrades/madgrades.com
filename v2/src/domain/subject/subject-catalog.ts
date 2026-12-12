import { offeringOf } from "../course/course-cues.ts";
import type { Term } from "../terms/term.ts";
import type { SubjectCourseRow } from "./subject-view.ts";

/** Regular academic season used for next-semester cadence filtering. */
export type RegularSeason = "fall" | "spring";

/** Level buckets for grouping a subject's courses like the UW bulletin. */
export type LevelBucket =
  "under-100" | "100" | "200" | "300" | "400" | "500" | "600+";

export const levelBuckets: readonly LevelBucket[] = [
  "under-100",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600+",
];

const levelBucketSet = new Set<string>(levelBuckets);

/** True when `value` is a valid course level bucket. */
export function isLevelBucket(value: string): value is LevelBucket {
  return levelBucketSet.has(value);
}

/** One level section in a subject catalog. */
export interface LevelGroup {
  readonly bucket: LevelBucket;
  readonly courses: readonly SubjectCourseRow[];
}

const titleOrder = new Intl.Collator("en", { numeric: true });

function numericCourseNumber(courseNumber: string): number {
  const match = /\d+/.exec(courseNumber);
  return match === null ? Number.MAX_SAFE_INTEGER : Number(match[0]);
}

/** The level bucket for a course number such as "577" or "41". */
export function levelBucketOf(courseNumber: string): LevelBucket {
  const n = numericCourseNumber(courseNumber);
  if (n < 100) {
    return "under-100";
  }
  if (n < 200) {
    return "100";
  }
  if (n < 300) {
    return "200";
  }
  if (n < 400) {
    return "300";
  }
  if (n < 500) {
    return "400";
  }
  if (n < 600) {
    return "500";
  }
  return "600+";
}

function byCourseNumber(a: SubjectCourseRow, b: SubjectCourseRow): number {
  const diff =
    numericCourseNumber(a.course.number) - numericCourseNumber(b.course.number);
  if (diff !== 0) {
    return diff;
  }
  return titleOrder.compare(a.course.title, b.course.title);
}

/**
 * Groups courses by level bucket in bulletin order (under-100 through 600+),
 * omitting empty buckets and sorting each bucket by course number ascending.
 */
export function groupCoursesByLevel(
  rows: readonly SubjectCourseRow[],
): readonly LevelGroup[] {
  const buckets = new Map<LevelBucket, SubjectCourseRow[]>();
  for (const row of rows) {
    const bucket = levelBucketOf(row.course.number);
    const list = buckets.get(bucket);
    if (list === undefined) {
      buckets.set(bucket, [row]);
    } else {
      list.push(row);
    }
  }
  const groups: LevelGroup[] = [];
  for (const bucket of levelBuckets) {
    const list = buckets.get(bucket);
    if (list !== undefined && list.length > 0) {
      list.sort(byCourseNumber);
      groups.push({ bucket, courses: list });
    }
  }
  return groups;
}

/**
 * The newest term appearing across the subject's course rows, or undefined
 * when the API response has no offering cues.
 */
export function latestOfferedTerm(
  rows: readonly SubjectCourseRow[],
): Term | undefined {
  let latest: Term | undefined;
  for (const row of rows) {
    const candidates = [
      ...(row.cues?.lastTerm === undefined ? [] : [row.cues.lastTerm]),
      ...(row.cues?.recentTerms ?? []),
    ];
    for (const term of candidates) {
      if (latest === undefined || term.code > latest.code) {
        latest = term;
      }
    }
  }
  return latest;
}

/** Courses offered in `termCode`, based on their offering cues. */
export function filterOfferedInTerm(
  rows: readonly SubjectCourseRow[],
  termCode: number,
): readonly SubjectCourseRow[] {
  return rows.filter(
    (row) =>
      row.cues?.lastTerm?.code === termCode ||
      (row.cues?.recentTerms.some((term) => term.code === termCode) ?? false),
  );
}

/**
 * The next regular semester after `term`: Fall -> Spring, Spring/Summer -> Fall.
 */
export function nextRegularSeason(
  term: Term | undefined,
): RegularSeason | undefined {
  if (term === undefined) {
    return undefined;
  }
  return term.season === "fall" ? "spring" : "fall";
}

/** Courses that regularly run in `season` (that season alone or Fall & Spring). */
export function filterUsuallySeason(
  rows: readonly SubjectCourseRow[],
  season: RegularSeason,
): readonly SubjectCourseRow[] {
  return rows.filter((row) => {
    const offering =
      row.cues === undefined ? undefined : offeringOf(row.cues.recentTerms);
    return offering === "every-term" || offering === season;
  });
}

/** Distinct level buckets present in `rows`, in bulletin order. */
export function availableLevels(
  rows: readonly SubjectCourseRow[],
): readonly LevelBucket[] {
  const present = new Set<LevelBucket>();
  for (const row of rows) {
    present.add(levelBucketOf(row.course.number));
  }
  return levelBuckets.filter((bucket) => present.has(bucket));
}

/** Courses in any of `levels`; returns all `rows` when `levels` is empty. */
export function filterByLevels(
  rows: readonly SubjectCourseRow[],
  levels: readonly LevelBucket[],
): readonly SubjectCourseRow[] {
  if (levels.length === 0) {
    return rows;
  }
  const allowed = new Set(levels);
  return rows.filter((row) => allowed.has(levelBucketOf(row.course.number)));
}

/**
 * A subject's course list split by whether each course ran in the data's
 * last 3 academic years, the window the API's `recentTerms` covers.
 * "current" keeps those courses in the list and folds the rest below it;
 * "all-older" is a list where none ran lately, shown as is with a note.
 */
export type RecentSplit =
  | {
      readonly kind: "current";
      readonly current: readonly SubjectCourseRow[];
      readonly older: readonly SubjectCourseRow[];
    }
  | { readonly kind: "all-older"; readonly older: readonly SubjectCourseRow[] };

/**
 * Splits `rows` by recent offering, keeping each side in the order given.
 * A row without offering cues stays current: we don't fold what we can't
 * date.
 */
export function splitByRecentOffering(
  rows: readonly SubjectCourseRow[],
): RecentSplit {
  const current: SubjectCourseRow[] = [];
  const older: SubjectCourseRow[] = [];
  for (const row of rows) {
    if (row.cues === undefined || row.cues.recentTerms.length > 0) {
      current.push(row);
    } else {
      older.push(row);
    }
  }
  return current.length === 0 && older.length > 0
    ? { kind: "all-older", older }
    : { kind: "current", current, older };
}

/**
 * The year an older course last ran at the latest, given the newest term in
 * the data: the recent window is that term and the 8 before it, so the
 * newest term outside it is the same season 3 years earlier.
 */
export function notOfferedSinceYear(newestTerm: Term): number {
  return newestTerm.year - 3;
}
