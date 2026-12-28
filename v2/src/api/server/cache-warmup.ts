import {
  coursePath,
  instructorPath,
  subjectPath,
} from "../../domain/url/entity-path.ts";
import type { ExploreRowView } from "../../domain/listing/list-views.ts";
import type { VisitorApi } from "./madgrades-api.ts";

/**
 * What a warm-up renders after a new data release or a restart, so the
 * first visitors find the site's API cache full (docs/PERFORMANCE.md,
 * "Cache warm-up"): home, explore, the pages visitors asked for most since
 * the server started, then the courses, subjects and instructors with the
 * most students graded. At most `warmupPages` pages, 2 at a time, so a
 * visitor's render never queues behind more than two, and well inside the
 * API's burst for one network (60 pages).
 */
export const warmupPages = 40;
const warmupConcurrency = 2;
/** Of each kind, from the explore tables, when traffic doesn't fill it. */
const rankedPerKind = 12;
/** Paths the traffic count keeps at most; the least asked for go first. */
const trafficPathLimit = 2_000;

/** Whether a page's render fills the API cache visitors share. */
export function isWarmable(path: string): boolean {
  return (
    path === "/" ||
    path === "/explore" ||
    path.startsWith("/explore/") ||
    path.startsWith("/courses/") ||
    path.startsWith("/subjects/") ||
    path.startsWith("/instructors/") ||
    path === "/majors" ||
    path.startsWith("/majors/")
  );
}

/** How often each page was asked for since the server started. */
export class PageTraffic {
  readonly #counts = new Map<string, number>();

  /**
   * Counts a page view of `path`, if it is warmable. Queries are left out:
   * most (campaign tags, a chosen term) make the same API calls as the
   * plain page, and would only take its warm-up slots.
   */
  record(path: string): void {
    if (!isWarmable(path)) {
      return;
    }
    this.#counts.set(path, (this.#counts.get(path) ?? 0) + 1);
    if (this.#counts.size > trafficPathLimit) {
      const kept = this.top(trafficPathLimit / 2);
      this.#counts.clear();
      for (const [index, keptPath] of kept.entries()) {
        // Order survives; counts restart low so new favourites can rise.
        this.#counts.set(keptPath, kept.length - index);
      }
    }
  }

  /** The `limit` most asked-for pages, most first. */
  top(limit: number): string[] {
    return [...this.#counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([path]) => path);
  }
}

/** The busiest courses, subjects and instructors, by students graded. */
export interface RankedPages {
  readonly courses: readonly string[];
  readonly subjects: readonly string[];
  readonly instructors: readonly string[];
}

/**
 * The pages to warm, in order: home and explore, then the busiest pages by
 * traffic, then the ranked ones taken a course, a subject and an
 * instructor at a time, without repeats, at most `limit`.
 */
export function warmupPaths(
  traffic: readonly string[],
  ranked: RankedPages,
  limit: number,
): string[] {
  const interleaved: string[] = [];
  const longest = Math.max(
    ranked.courses.length,
    ranked.subjects.length,
    ranked.instructors.length,
  );
  for (let i = 0; i < longest; i++) {
    for (const kind of [ranked.courses, ranked.subjects, ranked.instructors]) {
      const path = kind[i];
      if (path !== undefined) {
        interleaved.push(path);
      }
    }
  }
  return [...new Set(["/", "/explore", ...traffic, ...interleaved])].slice(
    0,
    limit,
  );
}

/** Each explore table's first rows as page paths, from one API page. */
export async function rankedPages(api: VisitorApi): Promise<RankedPages> {
  const table = (entity: "course" | "instructor" | "subject") =>
    api
      .explorePage({
        entity,
        sort: "graded",
        ascending: false,
        subjects: [],
        instructors: [],
        minGraded: undefined,
        minAverageGraded: undefined,
        page: 1,
      })
      .then((view) => view.rows.slice(0, rankedPerKind));
  const [courses, subjects, instructors] = await Promise.all([
    table("course"),
    table("subject"),
    table("instructor"),
  ]);
  return {
    courses: courses.map((row: ExploreRowView) =>
      coursePath({ code: row.code, title: row.name }),
    ),
    subjects: subjects.map((row) =>
      subjectPath({ code: row.id, name: row.name }),
    ),
    instructors: instructors.map((row) =>
      instructorPath({ code: row.code, name: row.name }),
    ),
  };
}

/** How a warm-up went. */
export interface WarmupResult {
  readonly rendered: number;
  readonly failed: number;
}

/**
 * Renders each path with `render`, `warmupConcurrency` at a time. A failed
 * page is counted and the rest still render. Once `signal` aborts, no more
 * pages start and the open ones are told to stop.
 */
export async function warmPages(
  paths: readonly string[],
  render: (path: string, signal: AbortSignal) => Promise<void>,
  signal: AbortSignal,
): Promise<WarmupResult> {
  const queue = [...paths];
  let rendered = 0;
  let failed = 0;
  // A function, since the signal changes while a render is awaited.
  const aborted = () => signal.aborted;
  const worker = async () => {
    for (
      let path = queue.shift();
      path !== undefined && !aborted();
      path = queue.shift()
    ) {
      try {
        await render(path, signal);
        rendered++;
      } catch (error) {
        if (aborted()) {
          break;
        }
        failed++;
        console.error(`Cache warm-up: ${path} failed`, error);
      }
    }
  };
  await Promise.all(Array.from({ length: warmupConcurrency }, () => worker()));
  return { rendered, failed };
}
