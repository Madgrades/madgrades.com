// Requisites pages built through the wire conversion, for tests of the
// page and the course page's section. Listings get made-up course codes.
import { create } from "@bufbuild/protobuf";
import { prerequisitesViewFromWire } from "../../api/wire/prerequisites-wire.ts";
import {
  LeadKind,
  ShowCoursePrerequisitesPageResponseSchema,
} from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import { CourseRequisites_ParseCoverage as Coverage } from "../../gen/madgrades/v2/requisites_pb.ts";
import type { PrerequisitesView } from "../../domain/prerequisites/prerequisites-view.ts";

export { Coverage };

export type Tree = Record<string, unknown>;
export const course = (code: string): Tree => ({
  type: "course",
  code,
  printed: code,
});
export const and = (...args: Tree[]): Tree => ({ type: "and", args });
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

/** PSYCH 403's page with these requisites, as the API sends them. */
export function view(
  coverage: Coverage,
  text: string,
  tree: Tree | undefined,
  extra: {
    /** Listings the Guide says the course is not open to after. */
    exclusions?: readonly string[];
    /** Courses that list it as a requisite, by their listing. */
    later?: readonly string[];
  } = {},
): PrerequisitesView {
  const exclusions = extra.exclusions ?? [];
  const listings = [
    ...new Set(["PSYCH 202", ...listingsOf(tree), ...exclusions]),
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
      courses: listings.map((listing, index) => ({
        listing,
        course: {
          name: `courses/c${String(index)}`,
          code: `c${String(index).padStart(3, "0")}`,
          title: `Course ${listing}`,
        },
        hasPage: true,
      })),
      laterCourses: (extra.later ?? []).map((listing, index) => ({
        course: {
          name: `courses/l${String(index)}`,
          code: `l${String(index).padStart(3, "0")}`,
          title: `Course ${listing}`,
        },
        codes: [listing],
        kind: LeadKind.REQUIRED,
      })),
    }),
  );
  if (found === undefined) {
    throw new Error("no view");
  }
  return found;
}
