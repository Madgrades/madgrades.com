// Requisites pages built through the wire conversion, for tests of the
// page and the course page's section. Listings get made-up course codes.
import { create } from "@bufbuild/protobuf";
import { prerequisitesViewFromWire } from "./prerequisites-wire.ts";
import { ShowCoursePrerequisitesPageResponseSchema } from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import { CourseRequisites_ParseCoverage as Coverage } from "../../gen/madgrades/v2/requisites_pb.ts";
import { Term_Season } from "../../gen/madgrades/v2/term_pb.ts";
import type { PrerequisitesView } from "../../domain/prerequisites/prerequisites-view.ts";

export { Coverage };

export type Tree = Record<string, unknown>;
export const course = (code: string): Tree => ({
  type: "course",
  code,
  printed: code,
});
export const and = (...args: Tree[]): Tree => ({ type: "and", args });
export const concurrent = (...args: Tree[]): Tree => ({
  type: "concurrent",
  args,
});
export const audience = (text: string): Tree => ({ type: "audience", text });
export const or = (...args: Tree[]): Tree => ({ type: "or", args });

function listingsOf(tree: Tree | undefined): string[] {
  if (tree === undefined) {
    return [];
  }
  return tree.type === "course"
    ? [tree.code as string]
    : Array.isArray(tree.args)
      ? (tree.args as Tree[]).flatMap(listingsOf)
      : [];
}

/** A course that lists PSYCH 403, as the API sends it; read in full with a tree. */
export interface LaterFixture {
  readonly listing: string;
  readonly tree?: Tree;
  /** The Guide's words; the API before these were sent leaves them empty. */
  readonly text?: string;
  readonly coverage?: Coverage;
  readonly exclusions?: readonly string[];
  /** Its last term, a spring, sent for a course not taught in years. */
  readonly lastSpring?: number;
}

/** A listing's made-up course code, such as `cpsych202`. */
export const codeFor = (listing: string): string =>
  `c${listing.replace(/\W/g, "").toLowerCase()}`;

/** What a check on a listing's course is stored as. */
export const keyFor = (listing: string): string => `course:${codeFor(listing)}`;

const courseRef = (listing: string) => ({
  name: `courses/${codeFor(listing)}`,
  code: codeFor(listing),
  title: `Course ${listing}`,
});

/** PSYCH 403's page with these requisites, as the API sends them. */
export function view(
  coverage: Coverage,
  text: string,
  tree: Tree | undefined,
  extra: {
    /** Listings the Guide says the course is not open to after. */
    exclusions?: readonly string[];
    /** Courses that list it as a requisite. */
    later?: readonly LaterFixture[];
    /** Its requisites' own words, by listing. */
    requisitesOf?: Readonly<Record<string, string>>;
  } = {},
): PrerequisitesView {
  const exclusions = extra.exclusions ?? [];
  const later = extra.later ?? [];
  const listings = [
    ...new Set([
      "PSYCH 202",
      ...listingsOf(tree),
      ...exclusions,
      ...later.flatMap((row) => [
        ...listingsOf(row.tree),
        ...(row.exclusions ?? []),
      ]),
    ]),
  ];
  const found = prerequisitesViewFromWire(
    create(ShowCoursePrerequisitesPageResponseSchema, {
      course: {
        name: "courses/x",
        title: "Psychology of Personality",
        code: "nzbq",
        number: "403",
      },
      codes: ["PSYCH 403"],
      requisites: {
        text,
        parseCoverage: coverage,
        ...(tree === undefined ? {} : { tree: tree as never }),
        exclusions: [...exclusions],
        courses: listings.map((listing) => ({ listing })),
        source: {
          academicYear: "2026-27",
          url: "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
          archiveUrl:
            "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
          page: 1958,
        },
      },
      courses: listings.map((listing) =>
        listing === "PSYCH 403"
          ? {
              listing,
              course: {
                name: "courses/x",
                code: "nzbq",
                title: "Psychology of Personality",
              },
              hasPage: true,
            }
          : {
              listing,
              course: courseRef(listing),
              hasPage: true,
              requisitesText: extra.requisitesOf?.[listing] ?? "",
            },
      ),
      laterCourses: later.map((row) => ({
        course: courseRef(row.listing),
        codes: [row.listing],
        parseCoverage:
          row.coverage ??
          (row.tree === undefined ? Coverage.UNPARSED : Coverage.FULL),
        ...(row.tree === undefined ? {} : { tree: row.tree as never }),
        requisitesText: row.text ?? "",
        exclusions: [...(row.exclusions ?? [])],
        ...(row.lastSpring === undefined
          ? {}
          : {
              lastTerm: {
                name: `terms/${String((row.lastSpring - 1900) * 10 + 4)}`,
                season: Term_Season.SPRING,
                year: row.lastSpring,
              },
            }),
      })),
    }),
  );
  if (found === undefined) {
    throw new Error("no view");
  }
  return found;
}
