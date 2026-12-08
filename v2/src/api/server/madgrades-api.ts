import {
  Code,
  ConnectError,
  createClient,
  createContextValues,
  type CallOptions,
  type Transport,
} from "@connectrpc/connect";
import { CourseService } from "../../gen/madgrades/v2/course_pb.ts";
import { InstructorService } from "../../gen/madgrades/v2/instructor_pb.ts";
import { SubjectService } from "../../gen/madgrades/v2/subject_pb.ts";
import { TermService } from "../../gen/madgrades/v2/term_pb.ts";
import { VersionService } from "../../gen/madgrades/v2/version_pb.ts";
import type {
  Course,
  CourseGrades,
  Instructor,
  Subject,
} from "../../domain/course/course.ts";
import { pagesToSkip } from "../../domain/paging/page-numbers.ts";
import type { Term } from "../../domain/terms/term.ts";
import {
  courseFromWire,
  courseGradesFromWire,
  instructorFromWire,
  subjectFromWire,
  taughtCoursesFromWire,
  termFromWire,
  type TaughtCourse,
} from "../wire/wire-conversion.ts";
import { termCodeOf } from "../../domain/terms/term.ts";
import { ResponseCache } from "./response-cache.ts";
import { visitorKey } from "./transport.ts";

/** The API's largest page. */
const maxPageSize = 100;
/** How long the data version is trusted before asking the API again. */
const versionTtlMs = 60_000;

/** A page of a list, with how many items match in all. */
export interface ListPage<T> {
  readonly items: readonly T[];
  readonly total: number;
}

/** What a List call takes: an AIP-160 filter, an order and an offset. */
export interface ListQuery {
  readonly filter: string;
  readonly orderBy: string;
  readonly offset: number;
  readonly pageSize: number;
}

/**
 * The site's server-side API: each method returns site models, cached by
 * the API's data version. One instance per process; `forVisitor` binds a
 * request's visitor address. Not found is `undefined`; other errors throw.
 */
export class MadgradesApi {
  readonly #cache = new ResponseCache(5_000);
  readonly #courses;
  readonly #instructors;
  readonly #subjects;
  readonly #terms;
  readonly #version;
  #dataVersion: { value: Promise<string>; checkedAt: number } | undefined;

  constructor(transport: Transport) {
    this.#courses = createClient(CourseService, transport);
    this.#instructors = createClient(InstructorService, transport);
    this.#subjects = createClient(SubjectService, transport);
    this.#terms = createClient(TermService, transport);
    this.#version = createClient(VersionService, transport);
  }

  forVisitor(address: string | undefined): VisitorApi {
    return new VisitorApi(this, {
      contextValues: createContextValues().set(visitorKey, address),
    });
  }

  /** @internal Used by VisitorApi. */
  dataVersion(options: CallOptions, now: number): Promise<string> {
    const current = this.#dataVersion;
    if (current !== undefined && now - current.checkedAt < versionTtlMs) {
      return current.value;
    }
    const value = this.#version
      .getVersion({ name: "version" }, options)
      .then((v) => v.dataVersion);
    this.#dataVersion = { value, checkedAt: now };
    value.catch(() => {
      if (this.#dataVersion?.value === value) {
        this.#dataVersion = undefined;
      }
    });
    return value;
  }

  /** @internal */
  cached<T>(version: string, key: string, load: () => Promise<T>): Promise<T> {
    return this.#cache.get(version, key, load);
  }

  /** @internal */
  get clients() {
    return {
      courses: this.#courses,
      instructors: this.#instructors,
      subjects: this.#subjects,
      terms: this.#terms,
    };
  }
}

function notFoundAsUndefined<T>(promise: Promise<T>): Promise<T | undefined> {
  return promise.catch((error: unknown) => {
    if (error instanceof ConnectError && error.code === Code.NotFound) {
      return undefined;
    }
    throw error;
  });
}

/** The API for one page request. Calls with no dependency run in parallel. */
export class VisitorApi {
  readonly #api: MadgradesApi;
  readonly #options: CallOptions;

  constructor(api: MadgradesApi, options: CallOptions) {
    this.#api = api;
    this.#options = options;
  }

  async #cached<T>(
    key: string,
    load: (options: CallOptions) => Promise<T>,
  ): Promise<T> {
    const version = await this.#api.dataVersion(this.#options, Date.now());
    return this.#api.cached(version, key, () => load(this.#options));
  }

  /** The data's version, such as `db-2026-12-07-d145580`. */
  dataVersion(): Promise<string> {
    return this.#api.dataVersion(this.#options, Date.now());
  }

  /** A course by a current or legacy ID. */
  course(id: string): Promise<Course | undefined> {
    return this.#cached(`course:${id}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.courses
          .getCourse({ name: `courses/${id}` }, o)
          .then(courseFromWire),
      ),
    );
  }

  courseGrades(id: string): Promise<CourseGrades | undefined> {
    return this.#cached(`course-grades:${id}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.courses
          .getCourseGrades({ name: `courses/${id}/grades` }, o)
          .then(courseGradesFromWire),
      ),
    );
  }

  /**
   * The codes of every term the course was offered in, graded or not; none
   * for a course that doesn't exist, which the course itself reports.
   */
  offeredTermCodes(id: string): Promise<readonly number[]> {
    return this.#cached(`offered-terms:${id}`, async (o) => {
      const codes: number[] = [];
      let pageToken = "";
      do {
        const page = await this.#api.clients.courses.listCourseOfferings(
          { parent: `courses/${id}`, pageSize: maxPageSize, pageToken },
          o,
        );
        for (const offering of page.courseOfferings) {
          const code = termCodeOf(offering.term);
          if (code !== undefined) {
            codes.push(code);
          }
        }
        pageToken = page.nextPageToken;
      } while (pageToken !== "");
      return codes;
    }).then(
      (codes) => codes,
      (error: unknown) => {
        if (error instanceof ConnectError && error.code === Code.NotFound) {
          return [];
        }
        throw error;
      },
    );
  }

  /** Every term, by code. */
  terms(): Promise<ReadonlyMap<number, Term>> {
    return this.#cached("terms", async (o) => {
      const terms = new Map<number, Term>();
      let pageToken = "";
      do {
        const page = await this.#api.clients.terms.listTerms(
          { pageSize: maxPageSize, pageToken },
          o,
        );
        for (const wire of page.terms) {
          const term = termFromWire(wire);
          if (term !== undefined) {
            terms.set(term.code, term);
          }
        }
        pageToken = page.nextPageToken;
      } while (pageToken !== "");
      return terms;
    });
  }

  /** Every subject, by code. */
  subjects(): Promise<ReadonlyMap<string, Subject>> {
    return this.#cached("subjects", async (o) => {
      const subjects = new Map<string, Subject>();
      let pageToken = "";
      do {
        const page = await this.#api.clients.subjects.listSubjects(
          { pageSize: maxPageSize, pageToken },
          o,
        );
        for (const wire of page.subjects) {
          const subject = subjectFromWire(wire);
          subjects.set(subject.code, subject);
        }
        pageToken = page.nextPageToken;
      } while (pageToken !== "");
      return subjects;
    });
  }

  instructor(id: string): Promise<Instructor | undefined> {
    return this.#cached(`instructor:${id}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.instructors
          .getInstructor({ name: `instructors/${id}` }, o)
          .then(instructorFromWire),
      ),
    );
  }

  /**
   * Instructors by ID, in batches of the API's limit, in parallel. IDs the
   * API doesn't know are left out: a batch with one fails as a whole, so it
   * is looked up one by one instead.
   */
  async instructors(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, Instructor>> {
    const sorted = [...new Set(ids)].sort();
    const batches: string[][] = [];
    for (let i = 0; i < sorted.length; i += maxPageSize) {
      batches.push(sorted.slice(i, i + maxPageSize));
    }
    const results = await Promise.all(
      batches.map((batch) =>
        this.#cached(`instructors:${batch.join(",")}`, (o) =>
          this.#api.clients.instructors
            .batchGetInstructors(
              { names: batch.map((id) => `instructors/${id}`) },
              o,
            )
            .then((r) => r.instructors.map(instructorFromWire)),
        ).catch(async (error: unknown) => {
          if (!(
            error instanceof ConnectError && error.code === Code.NotFound
          )) {
            throw error;
          }
          const found = await Promise.all(
            batch.map((id) => this.instructor(id)),
          );
          return found.filter((i) => i !== undefined);
        }),
      ),
    );
    return new Map(results.flat().map((i) => [i.id, i]));
  }

  /** The courses an instructor taught, with their grades in each. */
  taughtCourses(
    instructorId: string,
  ): Promise<readonly TaughtCourse[] | undefined> {
    return this.#cached(`taught:${instructorId}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.instructors
          .getInstructorGrades(
            { name: `instructors/${instructorId}/grades` },
            o,
          )
          .then(taughtCoursesFromWire),
      ),
    );
  }

  /**
   * A page of the courses that match a search's words, filtered and sorted
   * as `list` says (best match first for an empty `orderBy`), with how many
   * match in all.
   */
  searchCourses(query: string, list: ListQuery): Promise<ListPage<Course>> {
    return this.#list(
      `search-courses:${JSON.stringify(query)}`,
      list,
      async (request, o) => {
        const r = await this.#api.clients.courses.searchCourses(
          { query, ...request },
          o,
        );
        return {
          items: r.courses.map(courseFromWire),
          total: r.totalSize,
          next: r.nextPageToken,
        };
      },
    );
  }

  /** Instructors whose names match what someone is typing, best first. */
  searchInstructors(
    query: string,
    pageSize: number,
  ): Promise<readonly Instructor[]> {
    return this.#cached(
      `search-instructors:${String(pageSize)}:${query}`,
      (o) =>
        this.#api.clients.instructors
          .searchInstructors({ query, pageSize }, o)
          .then((r) => r.instructors.map(instructorFromWire)),
    );
  }

  /** Subjects whose names or codes match what someone is typing, best first. */
  searchSubjects(query: string, pageSize: number): Promise<readonly Subject[]> {
    return this.#cached(`search-subjects:${String(pageSize)}:${query}`, (o) =>
      this.#api.clients.subjects
        .searchSubjects({ query, pageSize }, o)
        .then((r) => r.subjects.map(subjectFromWire)),
    );
  }

  listCourses(query: ListQuery): Promise<ListPage<Course>> {
    return this.#list(`list-courses`, query, async (request, o) => {
      const r = await this.#api.clients.courses.listCourses(request, o);
      return {
        items: r.courses.map(courseFromWire),
        total: r.totalSize,
        next: r.nextPageToken,
      };
    });
  }

  listInstructors(query: ListQuery): Promise<ListPage<Instructor>> {
    return this.#list(`list-instructors`, query, async (request, o) => {
      const r = await this.#api.clients.instructors.listInstructors(request, o);
      return {
        items: r.instructors.map(instructorFromWire),
        total: r.totalSize,
        next: r.nextPageToken,
      };
    });
  }

  listSubjects(query: ListQuery): Promise<ListPage<Subject>> {
    return this.#list(`list-subjects`, query, async (request, o) => {
      const r = await this.#api.clients.subjects.listSubjects(request, o);
      return {
        items: r.subjects.map(subjectFromWire),
        total: r.totalSize,
        next: r.nextPageToken,
      };
    });
  }

  /**
   * A page of a List at any offset. Page tokens only go forward, so this
   * walks there with the largest pages first; each step is cached, so later
   * pages of the same list reuse the walk.
   */
  #list<T>(
    method: string,
    query: ListQuery,
    call: (
      request: {
        filter: string;
        orderBy: string;
        pageSize: number;
        pageToken: string;
      },
      options: CallOptions,
    ) => Promise<{ items: readonly T[]; total: number; next: string }>,
  ): Promise<ListPage<T>> {
    const base = `${method}:${query.filter}:${query.orderBy}`;
    return this.#cached(
      `${base}:${query.offset}:${query.pageSize}`,
      async (o) => {
        let pageToken = "";
        let offset = 0;
        for (const size of pagesToSkip(query.offset, maxPageSize)) {
          const token = pageToken;
          const step = await this.#cached(
            `${base}:skip:${offset}:${size}`,
            () =>
              call(
                {
                  filter: query.filter,
                  orderBy: query.orderBy,
                  pageSize: size,
                  pageToken: token,
                },
                o,
              ),
          );
          offset += size;
          pageToken = step.next;
          if (pageToken === "") {
            return { items: [], total: step.total };
          }
        }
        const page = await call(
          {
            filter: query.filter,
            orderBy: query.orderBy,
            pageSize: query.pageSize,
            pageToken,
          },
          o,
        );
        return { items: page.items, total: page.total };
      },
    );
  }
}
