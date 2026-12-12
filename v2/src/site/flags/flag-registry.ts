import type { MessageDescriptor } from "@lingui/core";
import { flagRegistryMessages as m } from "./flag-registry.messages.ts";
import { labsExperimentsMessages as labs } from "./labs-experiments.messages.ts";

/**
 * Where a flag is in its life, and so who may turn it on
 * (docs/DECISIONS.md, "Features ship behind server-side flags"):
 * - internal: unfinished; only a browser holding the owner's signed cookie.
 * - labs: any visitor who opts in on /labs, which lists it with its copy.
 * - launched: on for everyone; its flag and dead branch are due for removal.
 */
export type FlagStage =
  | { readonly kind: "internal" }
  | {
      readonly kind: "labs";
      /** The experiment's name on /labs. */
      readonly title: MessageDescriptor;
      /** One line on /labs saying what it does for a student. */
      readonly summary: MessageDescriptor;
      /** A screenshot of it, from public/, shown beside the line. */
      readonly picture?: LabsPicture;
      /**
       * The page it adds, such as `/majors`, which /labs links to once it is
       * on; unset for an experiment that changes existing pages.
       */
      readonly page?: `/${string}`;
    }
  | {
      readonly kind: "launched";
      /** When it went on for everyone, YYYY-MM-DD. */
      readonly launched: string;
    };

/** A picture of an experiment; its size keeps the page from shifting. */
export interface LabsPicture {
  /** Path under public/, such as `/labs/gpa-trends.webp`. */
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: MessageDescriptor;
}

export interface FlagDefinition {
  /** Lowercase words joined by hyphens, as cookies and GA4 carry it. */
  readonly name: string;
  /** What turning it on changes, for the people who work on the site. */
  readonly description: string;
  /** Who decides its stage: a GitHub login or a team. */
  readonly owner: string;
  readonly stage: FlagStage;
  /** When it was added, YYYY-MM-DD. */
  readonly added: string;
  /** What to delete when it is removed, and when. */
  readonly removal: string;
}

/**
 * Days a flag may stay launched before flag-registry.test.ts fails: by then
 * it has been on for everyone long enough that its off branch is dead code.
 */
export const launchedFlagMaxDays = 30;

/**
 * Every flag. Adding one is the first step of "How to ship a feature behind
 * a flag" (docs/ARCHITECTURE.md); removing one deletes its entry and every
 * `isFlagOn` that names it, which the type checker then finds.
 */
export const flagRegistry = [
  {
    name: "demo-flag",
    description:
      "Shows /flags/demo, a page that exists only behind this flag, to prove the flag system works end to end.",
    owner: "thekeenant",
    stage: { kind: "internal" },
    added: "2026-12-11",
    removal:
      "Delete with src/pages/flags/demo.astro and src/features/flags/demo-flag-page/ once the first real feature ships behind a flag.",
  },
  {
    name: "enrollment-history",
    description:
      "Adds a folded chart of students enrolled each fall and spring, from the Registrar's DIR section counts, below the grades on course pages.",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: m.enrollmentHistoryTitle,
      summary: m.enrollmentHistorySummary,
      picture: {
        src: "/labs/enrollment-history.webp",
        width: 640,
        height: 229,
        alt: m.enrollmentHistoryAlt,
      },
    },
    added: "2026-12-11",
    removal:
      "Delete with src/features/course/enrollment-history/, src/domain/course/enrollment-history.ts, VisitorApi.courseEnrollment and the course page's enrollment prop once it launches.",
  },
  {
    name: "gpa-trends",
    description:
      "Draws a weighted least-squares trend line on a course's GPA by term chart when the course qualifies (gpaTrendRule in src/domain/course/gpa-trend.ts), shades Spring 2020 to Spring 2021, and adds a caption comparing the change with the campus-wide one (#704).",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: labs.gpaTrendsTitle,
      summary: labs.gpaTrendsSummary,
      picture: {
        src: "/labs/gpa-trends.webp",
        width: 432,
        height: 216,
        alt: labs.gpaTrendsPictureAlt,
      },
    },
    added: "2026-12-11",
    removal:
      "On launch, drop the isFlagOn checks in src/pages/courses/[...path].astro; if it is dropped instead, delete src/domain/course/gpa-trend.ts, src/features/course/course-trend/, src/ui/gpa-trend/, the chart's trend prop and public/labs/gpa-trends.webp.",
  },
  {
    name: "majors",
    description:
      "Shows /majors, the newest Guide's majors A to Z, and /majors/<program>, a major's requirement groups as course cards with grades and a typical order from the requisite links (#650).",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: labs.majorsTitle,
      summary: labs.majorsSummary,
      page: "/majors",
    },
    added: "2026-12-11",
    removal:
      "On launch, drop the isFlagOn checks in src/pages/majors/ and add /majors to the sitemap and llms.txt; if it is dropped instead, delete src/pages/majors/, src/features/majors/, src/domain/program/, src/api/wire/program-wire.ts and VisitorApi.majors and majorPage.",
  },
  {
    name: "enrollment-rank",
    description:
      "Shows \"#N at UW by enrollment (year)\" below the grade chart, with the course Guide tags, for courses on UW's newest list of its 100 largest courses. It opens to a short note and UW's enrollment report as its source (#647).",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: labs.enrollmentRankTitle,
      summary: labs.enrollmentRankSummary,
      picture: {
        src: "/labs/enrollment-rank.webp",
        width: 640,
        height: 220,
        alt: labs.enrollmentRankPictureAlt,
      },
    },
    added: "2026-12-11",
    removal:
      "On launch, drop the isFlagOn checks in src/pages/courses/[...path].astro and src/pages/search.astro; if it is dropped instead, delete src/features/course/course-tags/enrollment-rank-tag.astro, its row and link in course-tags.astro, the course page's enrollmentRank prop and public/labs/enrollment-rank.webp.",
  },
  {
    name: "catalog-tags",
    description:
      "Shows the labels on a course's Course Designation line in the newest Guide (breadth, level, Gen Ed and so on) as small tags under the grade chart, with one disclaimer (#651), each linking to the list of courses with it at /search?designation=<slug> (#831).",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: labs.catalogTagsTitle,
      summary: labs.catalogTagsSummary,
      picture: {
        src: "/labs/catalog-tags.webp",
        width: 640,
        height: 220,
        alt: labs.catalogTagsPictureAlt,
      },
    },
    added: "2026-12-11",
    removal:
      "On launch, drop the isFlagOn check in src/pages/courses/[...path].astro; if it is dropped instead, delete its rows, disclaimer and links in src/features/course/course-tags/course-tags.astro, designation-rows.ts and its messages, the course page's designations prop and public/labs/catalog-tags.webp, and the search page's designation parameter (src/pages/search.astro, search-query.ts) and src/features/search/designation-list/.",
  },
  {
    name: "prerequisites",
    description:
      "Adds a requisites page per course at /courses/<code>/prerequisites (requisites as checkable rows kept in this browser, the courses that list it as a requisite, their own requisites folded, a graph on desktop) and a Requisites section on course pages.",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: m.prerequisitesTitle,
      summary: m.prerequisitesSummary,
      picture: {
        src: "/labs/prerequisites.webp",
        width: 640,
        height: 400,
        alt: m.prerequisitesAlt,
      },
    },
    added: "2026-12-11",
    removal:
      "Delete with src/features/prerequisites/, src/islands/prerequisite-checklist/, src/features/course/course-requisites/ and the route's and course page's flag checks once it launches.",
  },
  {
    name: "where-to-start",
    description:
      "Adds a Where to start section to subject pages: the courses with no requisites that the most other courses list as a requisite, then courses to take next.",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: m.whereToStartTitle,
      summary: m.whereToStartSummary,
      picture: {
        src: "/labs/where-to-start.webp",
        width: 640,
        height: 400,
        alt: m.whereToStartAlt,
      },
    },
    added: "2026-12-11",
    removal:
      "Delete with src/features/subject/where-to-start/ and VisitorApi.subjectWhereToStart once it launches.",
  },
  {
    name: "subject-enrollment",
    description:
      "Adds a folded chart of students enrolled in a subject's courses each fall and spring, from the Registrar's DIR section counts, below the course list on subject pages.",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: m.subjectEnrollmentTitle,
      summary: m.subjectEnrollmentSummary,
      picture: {
        src: "/labs/subject-enrollment.webp",
        width: 640,
        height: 146,
        alt: m.subjectEnrollmentAlt,
      },
    },
    added: "2026-12-12",
    removal:
      "Delete with VisitorApi.subjectEnrollment, src/domain/subject/subject-enrollment.ts and the subject page's enrollment prop once it launches.",
  },
] as const satisfies readonly FlagDefinition[];

export type FlagName = (typeof flagRegistry)[number]["name"];

/** Lowercase words joined by single hyphens. */
export const flagNamePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const byName: ReadonlyMap<string, FlagDefinition> = new Map(
  flagRegistry.map((flag) => [flag.name, flag]),
);

/** The registry's entry for a name from outside (a cookie, the environment). */
export function flagNamed(name: string): FlagDefinition | undefined {
  return byName.get(name);
}
