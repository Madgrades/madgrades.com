import type { ExploreRequest } from "../../domain/listing/list-views.ts";
import type { Term } from "../../domain/terms/term.ts";
import { choiceParam } from "../../domain/url/url-params.ts";

/**
 * How `/subjects` and `/instructors` can be sorted, from `?sort=`. There is
 * no GPA sort on purpose: the directories help find a subject or instructor,
 * not rank them by grades (docs/DESIGN.md, no grade hunting).
 */
export const directorySorts = [
  "name",
  "students",
  "courses",
  "recent",
] as const;
export type DirectorySort = (typeof directorySorts)[number];

/** Subjects list A to Z by default, as they always have. */
export const defaultSubjectSort: DirectorySort = "name";
/** Instructors list most students first by default, as they always have. */
export const defaultInstructorSort: DirectorySort = "students";

/**
 * The sort in `params`, or `fallback`. v1's explore links sorted by
 * `gpa_total`, the number of A to F grades, which is `students` here.
 */
export function directorySortParam(
  params: URLSearchParams,
  fallback: DirectorySort,
): DirectorySort {
  if (params.get("sort") === "gpa_total") {
    return "students";
  }
  return choiceParam(params, "sort", directorySorts) ?? fallback;
}

/** The URL's `sort` value: undefined for the page's default, so URLs stay short. */
export function sortUrlValue(
  sort: DirectorySort,
  fallback: DirectorySort,
): DirectorySort | undefined {
  return sort === fallback ? undefined : sort;
}

/** The explore page request's sort and direction for an instructors sort. */
export function exploreSortOf(
  sort: DirectorySort,
): Pick<ExploreRequest, "sort" | "ascending"> {
  switch (sort) {
    case "name":
      return { sort: "name", ascending: true };
    case "students":
      return { sort: "graded", ascending: false };
    case "courses":
      return { sort: "courses", ascending: false };
    case "recent":
      return { sort: "lastTerm", ascending: false };
  }
}

/** What a directory row is sorted by. */
export interface SortableEntry {
  readonly name: string;
  readonly graded: number;
  readonly courseCount: number;
  readonly lastTerm: Term | undefined;
}

/**
 * `entries` sorted by `sort`: names A to Z in `locale`, the others largest
 * or newest first. Ties, and entries never taught when sorting by the most
 * recent term, fall back to A to Z, so the order is stable.
 */
export function sortEntries<T extends SortableEntry>(
  entries: readonly T[],
  sort: DirectorySort,
  locale: string,
): T[] {
  const collator = new Intl.Collator(locale, { sensitivity: "base" });
  const byName = (a: T, b: T) => collator.compare(a.name, b.name);
  const key = (entry: T): number => {
    switch (sort) {
      case "name":
        return 0;
      case "students":
        return entry.graded;
      case "courses":
        return entry.courseCount;
      case "recent":
        return entry.lastTerm?.code ?? -1;
    }
  };
  return [...entries].sort((a, b) => key(b) - key(a) || byName(a, b));
}
