import {
  Code,
  ConnectError,
  createClient,
  createContextValues,
  type CallOptions,
  type Transport,
} from "@connectrpc/connect";
import { CourseService } from "../../gen/madgrades/v2/course_pb.ts";
import {
  CoursePageService,
  type ShowCoursePageResponse,
} from "../../gen/madgrades/v2/course_page_pb.ts";
import {
  ExploreEntity,
  ExplorePageService,
  ExploreSort,
} from "../../gen/madgrades/v2/explore_page_pb.ts";
import { CoursePrerequisitesPageService } from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import { InstructorService } from "../../gen/madgrades/v2/instructor_pb.ts";
import {
  OfferingPattern,
  SearchPageService,
  SearchPageSort,
} from "../../gen/madgrades/v2/search_page_pb.ts";
import { InstructorPageService } from "../../gen/madgrades/v2/instructor_page_pb.ts";
import {
  Program_Kind,
  ProgramService,
} from "../../gen/madgrades/v2/program_pb.ts";
import { ProgramPageService } from "../../gen/madgrades/v2/program_page_pb.ts";
import type { MajorSummary, MajorView } from "../../domain/program/major.ts";
import {
  majorSummaryFromWire,
  majorViewFromWire,
} from "../wire/program-wire.ts";
import { SubjectService } from "../../gen/madgrades/v2/subject_pb.ts";
import { SubjectPageService } from "../../gen/madgrades/v2/subject_page_pb.ts";
import { TermService } from "../../gen/madgrades/v2/term_pb.ts";
import { VersionService } from "../../gen/madgrades/v2/version_pb.ts";
import type {
  Course,
  CourseGrades,
  Instructor,
  Subject,
  SuggestResult,
} from "../../domain/course/course.ts";
import type {
  CourseSelection,
  CourseView,
} from "../../domain/course/course-view.ts";
import type {
  ExploreRequest,
  ExploreView,
  OfferingFilter,
  SearchRequest,
  SearchView,
} from "../../domain/listing/list-views.ts";
import { noGrades, type Grades } from "../../domain/grades/grades.ts";
import type { OfferingEnrollment } from "../../domain/course/enrollment-history.ts";
import type { SubjectEnrollment } from "../../domain/subject/subject-enrollment.ts";
import type { PrerequisitesView } from "../../domain/prerequisites/prerequisites-view.ts";
import type { WhereToStart } from "../../domain/prerequisites/starting-course.ts";
import {
  prerequisitesViewFromWire,
  whereToStartFromWire,
} from "../wire/prerequisites-wire.ts";
import type { InstructorOffering } from "../../domain/instructor/instructor-timeline.ts";
import type { InstructorView } from "../../domain/instructor/instructor-view.ts";
import type { SubjectView } from "../../domain/subject/subject-view.ts";
import type { Term } from "../../domain/terms/term.ts";
import {
  courseFromWire,
  courseGradesFromWire,
  coursePageCourseFromWire,
  exploreViewFromWire,
  gradesFromWire,
  instructorFromWire,
  instructorOfferingsFromWire,
  offeringEnrollmentFromWire,
  subjectEnrollmentFromWire,
  searchViewFromWire,
  suggestFromWire,
  instructorPageFromWire,
  subjectPageFromWire,
  subjectFromWire,
  termFromWire,
  type WireTermSource,
} from "../wire/wire-conversion.ts";
import type { ApiTiming } from "./api-timing.ts";
import { findNameRange, type NameRange } from "./name-range.ts";
import { ResponseCache } from "./response-cache.ts";
import { checkKey, pageKey, visitorKey } from "./transport.ts";

/**
 * Reads `termSources` when the updated api-v2 proto descriptor is synced,
 * returning undefined on older descriptors without a type cast.
 */
function readResponseTermSources(
  response: ShowCoursePageResponse & {
    readonly termSources?: readonly WireTermSource[] | undefined;
  },
): readonly WireTermSource[] | undefined {
  return response.termSources;
}

/** The API's largest page. */
const maxPageSize = 100;
/** How long the data version is trusted before asking the API again. */
const versionTtlMs = 60_000;

/**
 * Fills the cache for a data version before visitors move to it, or just
 * after the server starts (src/api/server/cache-warmup.ts). Visitors stay
 * on the cache generation they have until it settles, at most
 * `warmLimitMs`; `signal` aborts when that time is up, so it starts no
 * more renders.
 */
export type Warmup = (version: string, signal: AbortSignal) => Promise<void>;

/** The longest visitors stay on a release the API has moved past. */
const warmLimitMs = 60_000;

/** How many pages of the whole course list are read at once. */
const allCoursesConcurrency = 4;

/**
 * Every item of a List: the first page says how many there are, then the
 * other pages are read with `skip` (AIP-158), `atOnce` at a time (all of
 * them unless a long list says fewer). The first page to fail fails the
 * read, and no more pages start.
 */
async function readAll<T>(
  page: (skip: number) => Promise<ListPage<T>>,
  atOnce = Number.POSITIVE_INFINITY,
): Promise<T[]> {
  const first = await page(0);
  const skips: number[] = [];
  for (let skip = maxPageSize; skip < first.total; skip += maxPageSize) {
    skips.push(skip);
  }
  const rest: (readonly T[])[] = [];
  // The readers share one queue, so each page is read once.
  const waiting = [...skips.entries()];
  const reader = async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [index, skip] = next;
      try {
        rest[index] = (await page(skip)).items;
      } catch (error) {
        waiting.length = 0;
        throw error;
      }
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(atOnce, skips.length) }, reader),
  );
  return [first.items, ...rest].flat();
}

/** Instructors A to Z; the ID settles equal names, so pages never overlap. */
export const instructorNameOrder = "display_name, name";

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
 * request's visitor address and a new page ID. Not found is `undefined`; other errors throw.
 */
/**
 * Whether the API turned down a search for naming a designation it doesn't
 * have. Its InvalidArgument carries no details, only the message
 * `designations has "<slug>", which isn't a designation.`
 * (api.madgrades.com v2/src/data/search/designations.rs).
 */
export function isUnknownDesignation(error: unknown): boolean {
  return (
    error instanceof ConnectError &&
    error.code === Code.InvalidArgument &&
    error.rawMessage.includes("which isn't a designation")
  );
}

/** What api-v2 says about itself in GetVersion. */
export interface ApiVersion {
  /** The course-db release it serves. */
  readonly dataVersion: string;
  /** The git commit it was built from, if it reports one. */
  readonly buildRevision: string | undefined;
}

/**
 * Maximum entries kept in each worker's query cache. Each cached course page
 * takes ~150 KB in V8 old-space, so 5,000 entries blew past the 256 MiB
 * per-worker heap cap (`worker-pool.ts`) under crawler sweeps (#958). 300 keeps
 * the warm-up set (40 pages) plus hot traffic in memory while staying ~45 MiB
 * typical (~90 MiB worst-case) inside the cap.
 */
export const defaultQueryCacheSize = 300;

export class MadgradesApi {
  readonly #metadataCache = new ResponseCache(500);
  readonly #queryCache: ResponseCache;
  readonly #courses;
  readonly #coursePages;
  readonly #coursePrerequisitesPages;
  readonly #explorePages;
  readonly #instructors;
  readonly #searchPages;
  readonly #instructorPages;
  readonly #programs;
  readonly #programPages;
  readonly #subjects;
  readonly #subjectPages;
  readonly #terms;
  readonly #version;
  /** The last version GetVersion answered, and when that check started. */
  #dataVersion: { value: string; checkedAt: number } | undefined;
  #checkingVersion = false;
  /** A release being warmed before visitors move to it. */
  #warmingVersion: string | undefined;
  #warmup: Warmup | undefined;

  readonly #now: () => number;

  /** `now` is the clock the version check goes by, in milliseconds. */
  constructor(
    transport: Transport,
    now: () => number = Date.now,
    queryCacheSize = defaultQueryCacheSize,
  ) {
    this.#now = now;
    this.#queryCache = new ResponseCache(queryCacheSize);
    this.#courses = createClient(CourseService, transport);
    this.#coursePages = createClient(CoursePageService, transport);
    this.#coursePrerequisitesPages = createClient(
      CoursePrerequisitesPageService,
      transport,
    );
    this.#explorePages = createClient(ExplorePageService, transport);
    this.#instructors = createClient(InstructorService, transport);
    this.#searchPages = createClient(SearchPageService, transport);
    this.#instructorPages = createClient(InstructorPageService, transport);
    this.#programs = createClient(ProgramService, transport);
    this.#programPages = createClient(ProgramPageService, transport);
    this.#subjects = createClient(SubjectService, transport);
    this.#subjectPages = createClient(SubjectPageService, transport);
    this.#terms = createClient(TermService, transport);
    this.#version = createClient(VersionService, transport);
  }

  /**
   * The API for one page render by the visitor at `address`, whose calls
   * `timing` records. `check` is the check key one of our automated checks
   * sent, if it is one.
   */
  forVisitor(
    address: string | undefined,
    timing: ApiTiming,
    check?: string,
  ): VisitorApi {
    return new VisitorApi(this, timing, {
      contextValues: createContextValues()
        .set(visitorKey, address)
        .set(pageKey, crypto.randomUUID())
        .set(checkKey, check),
    });
  }

  /**
   * The API for one warm-up render of `version`, the release being warmed
   * or the current one, whose calls `timing` records.
   */
  forWarmup(version: string, timing: ApiTiming): VisitorApi {
    return new VisitorApi(
      this,
      timing,
      {
        contextValues: createContextValues().set(pageKey, crypto.randomUUID()),
      },
      version,
    );
  }

  /**
   * Calls `warmup` when the server first learns the data version, and for
   * every later release before visitors move to it.
   */
  onNewVersion(warmup: Warmup): void {
    this.#warmup = warmup;
  }

  /** The release a warm-up render fills: the one being warmed, if any. */
  get warmupVersion(): string | undefined {
    return this.#warmingVersion ?? this.#dataVersion?.value;
  }

  /**
   * @internal The data version to cache under, or undefined until the first
   * GetVersion answers. Never waits: when a check is due, it starts in the
   * background and this request uses what is known, so no page waits on it.
   */
  dataVersion(options: CallOptions): string | undefined {
    const now = this.#now();
    const known = this.#dataVersion;
    const due = known === undefined || now - known.checkedAt >= versionTtlMs;
    if (due && !this.#checkingVersion) {
      this.#checkingVersion = true;
      this.#version
        .getVersion({ name: "version" }, options)
        .then(
          (v) => this.#learnVersion(v.dataVersion, now),
          (error: unknown) => {
            // Cached answers keep serving; the next request checks again.
            console.error("GetVersion failed", error);
          },
        )
        .finally(() => {
          this.#checkingVersion = false;
        });
    }
    return known?.value;
  }

  /**
   * Takes the version GetVersion answered. A new release is warmed first,
   * in a cache generation of its own, while visitors keep the one they
   * have; no other check starts until it settles.
   */
  async #learnVersion(version: string, checkedAt: number): Promise<void> {
    const known = this.#dataVersion?.value;
    if (
      known === undefined ||
      version === known ||
      this.#warmup === undefined
    ) {
      this.#switchTo(version, checkedAt);
      if (known === undefined && this.#warmup !== undefined) {
        void this.#warm(this.#warmup, version);
      }
      return;
    }
    this.#metadataCache.prepare(version);
    this.#queryCache.prepare(version);
    this.#warmingVersion = version;
    await this.#warm(this.#warmup, version);
    this.#warmingVersion = undefined;
    this.#switchTo(version, this.#now());
  }

  /**
   * Runs a warm-up for at most `warmLimitMs`, then aborts it, so it can't
   * run on into the next release's; its failure is logged.
   */
  async #warm(warmup: Warmup, version: string): Promise<void> {
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, warmLimitMs);
    });
    try {
      await Promise.race([warmup(version, abort.signal), limit]);
    } catch (error) {
      console.error("Cache warm-up failed", error);
    } finally {
      clearTimeout(timer);
      abort.abort();
    }
  }

  #switchTo(version: string, checkedAt: number): void {
    this.#dataVersion = { value: version, checkedAt };
    this.#metadataCache.promote(version);
    this.#queryCache.promote(version);
  }

  /**
   * Whether api-v2 answers GetVersion within `timeoutMs`, for the health
   * check. It fails while api-v2 is down or has no course data yet.
   */
  answers(timeoutMs: number): Promise<boolean> {
    return this.#version.getVersion({ name: "version" }, { timeoutMs }).then(
      () => true,
      () => false,
    );
  }

  /**
   * The release api-v2 serves now and the commit it was built from, asked
   * afresh rather than the cached release pages use, or undefined when it
   * doesn't answer within `timeoutMs`.
   */
  currentVersion(timeoutMs: number): Promise<ApiVersion | undefined> {
    return this.#version.getVersion({ name: "version" }, { timeoutMs }).then(
      (v) => ({
        dataVersion: v.dataVersion,
        // Protobuf reads a field the answer lacks as "", so an image built
        // before the field, or outside CI, gives "".
        buildRevision: v.buildRevision === "" ? undefined : v.buildRevision,
      }),
      () => undefined,
    );
  }

  /** @internal */
  cached<T>(
    version: string | undefined,
    key: string,
    load: () => Promise<T>,
    bucket: "metadata" | "query" = "query",
  ): Promise<T> {
    const cache =
      bucket === "metadata" ? this.#metadataCache : this.#queryCache;
    return cache.get(version, key, load);
  }

  /** @internal */
  get clients() {
    return {
      courses: this.#courses,
      coursePages: this.#coursePages,
      coursePrerequisitesPages: this.#coursePrerequisitesPages,
      explorePages: this.#explorePages,
      instructors: this.#instructors,
      searchPages: this.#searchPages,
      instructorPages: this.#instructorPages,
      programs: this.#programs,
      programPages: this.#programPages,
      subjects: this.#subjects,
      subjectPages: this.#subjectPages,
      terms: this.#terms,
    };
  }
}

const exploreEntities: Readonly<
  Record<ExploreRequest["entity"], ExploreEntity>
> = {
  course: ExploreEntity.COURSES,
  instructor: ExploreEntity.INSTRUCTORS,
  subject: ExploreEntity.SUBJECTS,
};

const exploreSorts: Readonly<Record<ExploreRequest["sort"], ExploreSort>> = {
  graded: ExploreSort.UNSPECIFIED,
  gpa: ExploreSort.GPA,
  averageGraded: ExploreSort.AVERAGE_GRADED,
  name: ExploreSort.NAME,
  courses: ExploreSort.COURSES,
  lastTerm: ExploreSort.LAST_TERM,
};

const searchSorts: Readonly<Record<SearchRequest["sort"], SearchPageSort>> = {
  relevance: SearchPageSort.UNSPECIFIED,
  number: SearchPageSort.NUMBER,
  number_desc: SearchPageSort.NUMBER_DESCENDING,
};

const offeringPatterns: Readonly<Record<OfferingFilter, OfferingPattern>> = {
  "every-term": OfferingPattern.EVERY_TERM,
  fall: OfferingPattern.FALL,
  spring: OfferingPattern.SPRING,
  summer: OfferingPattern.SUMMER,
};

/** One course on its page: the course and its view. */
export interface CoursePageCourse {
  readonly course: Course;
  readonly view: CourseView;
}

/** The course page's data: the course, and the course it's compared with. */
export interface CoursePage {
  readonly course: CoursePageCourse;
  readonly compared: CoursePageCourse | undefined;
}

function wireSelection(selection: CourseSelection) {
  return {
    instructor:
      selection.instructorId === undefined
        ? ""
        : `instructors/${selection.instructorId}`,
    term:
      selection.termCode === undefined
        ? ""
        : `terms/${String(selection.termCode)}`,
  };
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
  readonly #timing: ApiTiming;
  readonly #options: CallOptions;
  /** A warm-up's release; visitors' calls use the current one. */
  readonly #version: string | undefined;

  constructor(
    api: MadgradesApi,
    timing: ApiTiming,
    options: CallOptions,
    version?: string,
  ) {
    this.#api = api;
    this.#timing = timing;
    this.#options = options;
    this.#version = version;
  }

  #cached<T>(
    key: string,
    load: (options: CallOptions) => Promise<T>,
    bucket: "metadata" | "query" = "query",
  ): Promise<T> {
    const version = this.#version ?? this.#api.dataVersion(this.#options);
    return this.#timing.record((missed) =>
      this.#api.cached(
        version,
        key,
        () => {
          missed();
          return load(this.#options);
        },
        bucket,
      ),
    );
  }

  /**
   * The course listed as `listing`, such as `psych-202`, most recently.
   * Undefined when none was, or when `listing` isn't one.
   */
  resolveCourseListing(listing: string): Promise<Course | undefined> {
    return this.#cached(`course-listing:${listing}`, (o) =>
      this.#api.clients.courses
        .resolveCourseListing({ listing }, o)
        .then((r) =>
          r.course === undefined ? undefined : courseFromWire(r.course),
        )
        .catch((error: unknown) => {
          if (
            error instanceof ConnectError &&
            (error.code === Code.NotFound ||
              error.code === Code.InvalidArgument)
          ) {
            return undefined;
          }
          throw error;
        }),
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
   * Everything the course page shows for a course and selection, and for a
   * course it's compared with, in one call. Undefined when the course
   * doesn't exist; `compared` is undefined when that course doesn't, or is
   * the course itself.
   */
  coursePage(
    id: string,
    selection: CourseSelection,
    compare:
      { readonly id: string; readonly selection: CourseSelection } | undefined,
  ): Promise<CoursePage | undefined> {
    const request = {
      name: `courses/${id}`,
      selection: wireSelection(selection),
      compareCourse: compare === undefined ? "" : `courses/${compare.id}`,
      compareSelection:
        compare === undefined ? undefined : wireSelection(compare.selection),
    };
    return this.#cached(`course-page:${JSON.stringify(request)}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.coursePages
          .showCoursePage(request, o)
          .then((r): CoursePage | undefined => {
            const responseSources = readResponseTermSources(r);
            const course =
              r.course === undefined
                ? undefined
                : coursePageCourseFromWire(r.course, responseSources);
            if (course === undefined) {
              return undefined;
            }
            return {
              course,
              compared:
                r.compared === undefined
                  ? undefined
                  : coursePageCourseFromWire(r.compared),
            };
          }),
      ),
    );
  }

  /**
   * The enrollment in each of a course's offerings, every term, for the
   * enrollment history. `id` is the course's UUID.
   */
  courseEnrollment(id: string): Promise<readonly OfferingEnrollment[]> {
    return this.#cached(`course-enrollment:${id}`, (o) =>
      readAll(async (skip) => {
        const page = await this.#api.clients.courses.listCourseOfferings(
          { parent: `courses/${id}`, pageSize: maxPageSize, skip },
          o,
        );
        return {
          items: page.courseOfferings.flatMap(
            (offering) => offeringEnrollmentFromWire(offering) ?? [],
          ),
          total: page.totalSize,
        };
      }),
    );
  }

  /**
   * Everything a course's prerequisites page shows, in one call. Undefined
   * when the course doesn't exist or has no prerequisites page.
   */
  coursePrerequisites(id: string): Promise<PrerequisitesView | undefined> {
    return this.#cached(`course-prerequisites:${id}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.coursePrerequisitesPages
          .showCoursePrerequisitesPage({ name: `courses/${id}` }, o)
          .then(prerequisitesViewFromWire),
      ),
    );
  }

  /**
   * Everything the instructor page shows, in one call. Undefined when the
   * instructor doesn't exist.
   */
  instructorPage(id: string): Promise<InstructorView | undefined> {
    return this.#cached(`instructor-page:${id}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.instructorPages
          .showInstructorPage({ name: `instructors/${id}` }, o)
          .then(instructorPageFromWire),
      ),
    );
  }

  /**
   * Every graded course offering an instructor taught, for the teaching
   * timeline grid. Empty when the instructor has no graded offerings.
   */
  instructorOfferings(id: string): Promise<readonly InstructorOffering[]> {
    return this.#cached(`instructor-offerings:${id}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.instructors
          .getInstructorGrades({ name: `instructors/${id}/grades` }, o)
          .then(instructorOfferingsFromWire),
      ).then((offerings) => offerings ?? []),
    );
  }

  /**
   * Every major the newest Guide prints whose requirements Madgrades found,
   * in its order. ListPrograms pages by
   * token, so the pages are read one after another; the answer is cached by
   * data version.
   */
  majors(): Promise<readonly MajorSummary[]> {
    return this.#cached(
      "majors",
      async (o) => {
        const majors: MajorSummary[] = [];
        let pageToken = "";
        do {
          const page = await this.#api.clients.programs.listPrograms(
            { pageSize: maxPageSize, pageToken, filter: "kind = KIND_MAJOR" },
            o,
          );
          majors.push(
            ...page.programs
              .filter((program) => program.found)
              .map(majorSummaryFromWire),
          );
          pageToken = page.nextPageToken;
        } while (pageToken !== "");
        return majors;
      },
      "metadata",
    );
  }

  /**
   * Everything a program's page shows, in one call. Undefined when the
   * program doesn't exist.
   */
  majorPage(slug: string): Promise<MajorView | undefined> {
    return this.#cached(`major-page:${slug}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.programPages
          .showProgramPage({ name: `programs/${slug}` }, o)
          .then(majorViewFromWire),
      ),
    );
  }

  /**
   * Everything the subject page shows, with the page of its courses `query`
   * asks for (its filter is ignored), in one call. Undefined when the
   * subject doesn't exist.
   */
  subjectPage(
    code: string,
    query: Omit<ListQuery, "filter">,
  ): Promise<SubjectView | undefined> {
    const request = {
      name: `subjects/${code}`,
      orderBy: query.orderBy,
      skip: query.offset,
      pageSize: query.pageSize,
    };
    return this.#cached(`subject-page:${JSON.stringify(request)}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.subjectPages
          .showSubjectPage(request, o)
          .then(subjectPageFromWire),
      ),
    );
  }

  /**
   * A subject's "Where to start": the courses that need no course first and
   * lead to the most, then the key next steps. Undefined when the subject
   * doesn't exist.
   */
  subjectWhereToStart(code: string): Promise<WhereToStart | undefined> {
    return this.#cached(`subject-where-to-start:${code}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.subjectPages
          .showSubjectPage(
            {
              name: `subjects/${code}`,
              pageSize: 1,
              includeStartingCourses: true,
            },
            o,
          )
          .then(whereToStartFromWire),
      ),
    );
  }

  /**
   * The students enrolled in a subject's courses each term, with their
   * sources. Undefined when the subject doesn't exist.
   */
  subjectEnrollment(code: string): Promise<SubjectEnrollment | undefined> {
    return this.#cached(`subject-enrollment:${code}`, (o) =>
      notFoundAsUndefined(
        this.#api.clients.subjectPages
          .showSubjectPage(
            {
              name: `subjects/${code}`,
              pageSize: 1,
              includeEnrollment: true,
            },
            o,
          )
          .then(subjectEnrollmentFromWire),
      ),
    );
  }

  /**
   * The full subject catalog: reads the first 100 courses and any remaining
   * pages in parallel so the page can group every course by level.
   */
  subjectCatalog(code: string): Promise<SubjectView | undefined> {
    return this.#cached(`subject-catalog:${code}`, async (o) => {
      const first = await notFoundAsUndefined(
        this.#api.clients.subjectPages
          .showSubjectPage(
            {
              name: `subjects/${code}`,
              orderBy: "",
              skip: 0,
              pageSize: maxPageSize,
            },
            o,
          )
          .then(subjectPageFromWire),
      );
      if (first === undefined || first.courses.total <= maxPageSize) {
        return first;
      }
      const skips: number[] = [];
      for (
        let skip = maxPageSize;
        skip < first.courses.total;
        skip += maxPageSize
      ) {
        skips.push(skip);
      }
      const rest = await Promise.all(
        skips.map((skip) =>
          this.#api.clients.subjectPages
            .showSubjectPage(
              {
                name: `subjects/${code}`,
                orderBy: "",
                skip,
                pageSize: maxPageSize,
              },
              o,
            )
            .then(subjectPageFromWire),
        ),
      );
      const allPages = [
        first,
        ...rest.filter((p): p is SubjectView => p !== undefined),
      ];
      return {
        ...first,
        courses: {
          items: allPages.flatMap((p) => p.courses.items),
          total: first.courses.total,
        },
        courseRows: allPages.flatMap((p) => p.courseRows),
      };
    });
  }

  /** Every term, by code. */
  terms(): Promise<ReadonlyMap<number, Term>> {
    return this.#cached(
      "terms",
      async (o) => {
        const wires = await readAll(async (skip) => {
          const page = await this.#api.clients.terms.listTerms(
            { pageSize: maxPageSize, skip },
            o,
          );
          return { items: page.terms, total: page.totalSize };
        });
        const terms = new Map<number, Term>();
        for (const wire of wires) {
          const term = termFromWire(wire);
          if (term !== undefined) {
            terms.set(term.code, term);
          }
        }
        return terms;
      },
      "metadata",
    );
  }

  /**
   * Campus-wide A-F grade distribution for one term, or `noGrades` when the
   * term has no grade reports (or the API does not serve `GetTermGrades` yet).
   */
  termGrades(termCode: number): Promise<Grades> {
    return this.#cached(`term-grades:${String(termCode)}`, (o) =>
      this.#api.clients.terms
        .getTermGrades({ name: `terms/${String(termCode)}/grades` }, o)
        .then((r) => gradesFromWire(r.distribution))
        .catch((error: unknown) => {
          if (
            error instanceof ConnectError &&
            (error.code === Code.NotFound || error.code === Code.Unimplemented)
          ) {
            return noGrades;
          }
          throw error;
        }),
    );
  }

  /** Every subject, by code. */
  subjects(): Promise<ReadonlyMap<string, Subject>> {
    return this.#cached(
      "subjects",
      async (o) => {
        const wires = await readAll(async (skip) => {
          const page = await this.#api.clients.subjects.listSubjects(
            { pageSize: maxPageSize, skip },
            o,
          );
          return { items: page.subjects, total: page.totalSize };
        });
        return new Map(
          wires.map(subjectFromWire).map((subject) => [subject.code, subject]),
        );
      },
      "metadata",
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
        };
      },
    );
  }

  /** Instructors whose names match what someone is typing, best first. */
  searchInstructors(
    query: string,
    pageSize: number,
    skip = 0,
  ): Promise<readonly Instructor[]> {
    return this.#cached(
      `search-instructors:${String(pageSize)}:${String(skip)}:${query}`,
      (o) =>
        this.#api.clients.instructors
          .searchInstructors({ query, pageSize, skip }, o)
          .then((r) => r.instructors.map(instructorFromWire)),
    );
  }

  /**
   * Where the instructors named from `from` up to `to` are in the list by
   * name. Finding it takes about 30 calls, so it is kept per data version
   * apart from the pages, which crawlers push out of the cache.
   */
  instructorNameRange(from: string, to: string): Promise<NameRange> {
    return this.#cached(
      `instructor-name-range:${from}:${to}`,
      (o) =>
        findNameRange(
          async (skip, pageSize) => {
            const page = await this.#api.clients.instructors.listInstructors(
              { orderBy: instructorNameOrder, skip, pageSize },
              o,
            );
            return {
              names: page.instructors.map(({ displayName }) => displayName),
              total: page.totalSize,
            };
          },
          from,
          to,
        ),
      "metadata",
    );
  }

  listInstructors(query: ListQuery): Promise<ListPage<Instructor>> {
    return this.#list(`list-instructors`, query, async (request, o) => {
      const r = await this.#api.clients.instructors.listInstructors(request, o);
      return {
        items: r.instructors.map(instructorFromWire),
        total: r.totalSize,
      };
    });
  }

  /** Subjects whose names or codes match what someone is typing, best first. */
  searchSubjects(query: string, pageSize: number): Promise<readonly Subject[]> {
    return this.#cached(`search-subjects:${String(pageSize)}:${query}`, (o) =>
      this.#api.clients.subjects
        .searchSubjects({ query, pageSize }, o)
        .then((r) => r.subjects.map(subjectFromWire)),
    );
  }

  /**
   * The code of every course with A to F grades, for the sitemap: over 100
   * calls, so it is read once per data version, a few pages at a time, and
   * only the codes are kept. It throws rather than answer with some missing,
   * as when a release replaces the data between two pages.
   */
  gradedCourseCodes(): Promise<readonly string[]> {
    return this.#cached(
      "graded-course-codes",
      async (o) => {
        let total = 0;
        const courses = await readAll(async (skip) => {
          const page = await this.#api.clients.courses.listCourses(
            { pageSize: maxPageSize, skip, filter: "graded >= 1" },
            o,
          );
          total = page.totalSize;
          return {
            items: page.courses.map(({ name, code }) => ({ name, code })),
            total,
          };
        }, allCoursesConcurrency);
        const read = new Set(courses.map((course) => course.name)).size;
        if (read !== total) {
          throw new Error(
            `Read ${String(read)} of ${String(total)} courses with grades`,
          );
        }
        return courses.map((course) => course.code);
      },
      "metadata",
    );
  }

  listCourses(query: ListQuery): Promise<ListPage<Course>> {
    return this.#list(`list-courses`, query, async (request, o) => {
      const r = await this.#api.clients.courses.listCourses(request, o);
      return {
        items: r.courses.map(courseFromWire),
        total: r.totalSize,
      };
    });
  }

  /**
   * A page of the explore table, with its filters' chips and the oldest
   * term, in one call.
   */
  explorePage(request: ExploreRequest): Promise<ExploreView> {
    const wire = {
      entity: exploreEntities[request.entity],
      sort: exploreSorts[request.sort],
      ascending: request.ascending,
      subjects: request.subjects.map((code) => `subjects/${code}`),
      instructors: request.instructors.map((id) => `instructors/${id}`),
      minGraded: request.minGraded,
      minAverageGraded: request.minAverageGraded,
      page: request.page,
    };
    return this.#cached(`explore-page:${JSON.stringify(wire)}`, (o) =>
      this.#api.clients.explorePages
        .showExplorePage(wire, o)
        .then(exploreViewFromWire),
    );
  }

  /**
   * Combined autocomplete suggestions across courses, subjects, and
   * instructors in a single parallel RPC.
   */
  suggest(query: string, limit = 8): Promise<SuggestResult> {
    return this.#cached(`suggest:${String(limit)}:${query}`, (o) =>
      this.#api.clients.searchPages
        .suggest({ query, limit, programKinds: [Program_Kind.MAJOR] }, o)
        .then(suggestFromWire),
    );
  }

  /**
   * A page of search results, with the filters' chips, the course being
   * compared and the query search corrected, in one call. Undefined when a
   * catalog designation the request names doesn't exist, which only a
   * request with designations can be.
   */
  searchPage(
    request: SearchRequest & { readonly designations?: undefined },
  ): Promise<SearchView>;
  searchPage(request: SearchRequest): Promise<SearchView | undefined>;
  searchPage(request: SearchRequest): Promise<SearchView | undefined> {
    const wire = {
      query: request.query,
      subjects: request.subjects.map((code) => `subjects/${code}`),
      instructors: request.instructors.map((id) => `instructors/${id}`),
      sort: searchSorts[request.sort],
      page: request.page,
      compareCourse:
        request.compareWith === undefined
          ? ""
          : `courses/${request.compareWith}`,
      termCode: request.termCode ?? 0,
      offeringPattern:
        request.offeringPattern === undefined
          ? OfferingPattern.UNSPECIFIED
          : offeringPatterns[request.offeringPattern],
      levels: request.levels === undefined ? [] : [...request.levels],
      designations:
        request.designations === undefined ? [] : [...request.designations],
      listDesignations: request.listDesignations === true,
      programKinds: [Program_Kind.MAJOR],
    };
    return this.#cached(`search-page:${JSON.stringify(wire)}`, (o) =>
      this.#api.clients.searchPages
        .showSearchPage(wire, o)
        .then(searchViewFromWire)
        .catch((error: unknown) => {
          // A slug the API no longer has, such as an old link's, is a list
          // that's gone. Any other bad argument is a bug, so it throws.
          if (isUnknownDesignation(error)) {
            return undefined;
          }
          throw error;
        }),
    );
  }

  /**
   * A page of a List at any offset, in one call: `skip` (AIP-158) starts it
   * that many items in, so a deep page costs the same as the first.
   */
  #list<T>(
    method: string,
    query: ListQuery,
    call: (
      request: {
        filter: string;
        orderBy: string;
        pageSize: number;
        skip: number;
      },
      options: CallOptions,
    ) => Promise<{ items: readonly T[]; total: number }>,
  ): Promise<ListPage<T>> {
    return this.#cached(
      `${method}:${query.filter}:${query.orderBy}:${query.offset}:${query.pageSize}`,
      async (o) => {
        const page = await call(
          {
            filter: query.filter,
            orderBy: query.orderBy,
            pageSize: query.pageSize,
            skip: query.offset,
          },
          o,
        );
        return { items: page.items, total: page.total };
      },
    );
  }
}
