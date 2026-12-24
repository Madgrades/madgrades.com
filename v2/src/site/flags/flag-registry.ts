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
      /**
       * The page it adds, such as `/majors`, which /labs links to once it is
       * on; unset for an experiment that changes existing pages.
       */
      readonly page?: `/${string}`;
      /**
       * For an experiment that changes existing pages: one that shows it,
       * which /labs links to once it is on.
       */
      readonly example?: `/${string}`;
    }
  | {
      readonly kind: "launched";
      /** When it went on for everyone, YYYY-MM-DD. */
      readonly launched: string;
    };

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
    name: "majors",
    description:
      "Shows /majors, the newest Guide's majors A to Z, and /majors/<program>, a major's requirement groups as course cards with grades (#650).",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: labs.majorsTitle,
      summary: labs.majorsSummary,
      page: "/majors",
    },
    added: "2026-12-11",
    removal:
      "After launch, delete every check that names it (the type checker lists them) and keep what they guard. If it is dropped instead, delete src/pages/majors/, src/features/majors/, src/domain/program/, src/api/wire/program-wire.ts, VisitorApi.majors, majorPage and what those checks guard. Each new Guide edition needs its closing notices read into src/domain/program/catalog-notes.ts until the program data carries them.",
  },
  {
    name: "catalog-tags",
    description:
      "Shows the labels on a course's Course Designation line in the newest Guide (breadth, level, Core GenEd and so on) as small tags under the grade chart, with one disclaimer (#651), each linking to the list of courses with it at /search?designation=<slug> (#831), which the search page's filter panel offers as checkboxes by category.",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: labs.catalogTagsTitle,
      summary: labs.catalogTagsSummary,
      example: "/search?designation=ethnic-st%2Fethnic-studies",
    },
    added: "2026-12-11",
    removal:
      "After launch, delete every check that names it (the type checker lists them) and keep what they guard. If it is dropped instead, delete what they guard, the catalog rows of src/features/course/course-tags/ (its enrollment rank row stays), src/features/search/designation-list/, search-filters/designation-groups.ts and the search page's designation parameter.",
  },
  {
    name: "prerequisites",
    description:
      "Adds a requisites page per course at /courses/<code>/prerequisites (the Guide's words, checkable rows kept in this browser, the courses that list it as a requisite, and the Guide's words for each requisite's own requisites) and a Requisites section on course pages.",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: m.prerequisitesTitle,
      summary: m.prerequisitesSummary,
      example: "/courses/pmlx/prerequisites",
    },
    added: "2026-12-11",
    removal:
      "After launch, delete every check that names it (the type checker lists them) and keep what they guard. If it is dropped instead, delete src/features/prerequisites/, src/islands/prerequisite-checklist/, src/features/course/course-requisites/, src/pages/courses/[code]/prerequisites.astro and [code]/[label]/prerequisites.astro.",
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
      example: "/subjects/266?start=1#courses",
    },
    added: "2026-12-11",
    removal:
      "After launch, delete the isFlagOn check in src/pages/subjects/[...path].astro and keep what it guards. If it is dropped instead, delete src/features/subject/where-to-start/, the subject page's start parameter and VisitorApi.subjectWhereToStart.",
  },
  {
    name: "warm-theme",
    description:
      "Switches the site to the warm paper light mode, warm charcoal dark mode, and rounded pill controls.",
    owner: "thekeenant",
    stage: {
      kind: "labs",
      title: m.warmThemeTitle,
      summary: m.warmThemeSummary,
    },
    added: "2026-12-13",
    removal:
      "After launch, move the values of src/theme/warm.css into src/theme/tokens.css (and its theme-color values into page-layout.astro), then delete warm.css and the check. If it is dropped instead, delete src/theme/warm.css and the check in src/ui/page-layout/page-layout.astro.",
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
