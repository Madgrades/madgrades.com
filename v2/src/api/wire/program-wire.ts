import { LeadKind } from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import {
  Program_Kind,
  type Program,
  type RequirementGroup as WireGroup,
} from "../../gen/madgrades/v2/program_pb.ts";
import type { ShowProgramPageResponse } from "../../gen/madgrades/v2/program_page_pb.ts";
import type { SearchPagePrograms } from "../../gen/madgrades/v2/search_page_pb.ts";
import type {
  CourseLink,
  GroupRule,
  LinkKind,
  MajorCourse,
  MajorMatches,
  MajorSummary,
  MajorView,
  RequirementGroup,
} from "../../domain/program/major.ts";
import { majorName, majorSchool } from "../../domain/program/school.ts";
import { courseFromWire, gpaGradesFromWire, idOf } from "./wire-conversion.ts";

/** A major on the list, from `ListPrograms`. */
export function majorSummaryFromWire(program: Program): MajorSummary {
  const page =
    program.source !== undefined && program.source.page > 0
      ? program.source.page
      : undefined;
  return {
    slug: idOf(program.name),
    name: majorName(program.displayName, program.qualifier),
    degree: program.degree,
    school: majorSchool("", program.qualifier, {
      academicYear: program.source?.academicYear ?? "",
      page,
    }),
    page,
  };
}

/**
 * The majors among the programs a search's words name, as /majors lists
 * them (the site has pages for majors only), or undefined when there are
 * none. They lead only when the API's first program is a major the site
 * shows, since the lead is about that program.
 */
export function majorMatchesFromWire(
  programs: SearchPagePrograms | undefined,
): MajorMatches | undefined {
  const shown = (programs?.programs ?? []).filter(
    (program) => program.kind === Program_Kind.MAJOR && program.found,
  );
  if (programs === undefined || shown.length === 0) {
    return undefined;
  }
  return {
    majors: shown.map(majorSummaryFromWire),
    lead: programs.lead && shown[0] === programs.programs[0],
  };
}

function ruleFromWire(group: WireGroup): GroupRule {
  switch (group.rule.case) {
    case "allCourses":
      return { kind: "all" };
    case "courseCount":
      return { kind: "courses", count: group.rule.value };
    case "creditCount":
      return { kind: "credits", count: group.rule.value };
    case undefined:
      return { kind: "unstated" };
  }
}

function groupFromWire(group: WireGroup): RequirementGroup {
  return {
    number: group.number,
    section: group.section,
    label: group.label,
    rule: ruleFromWire(group),
    lines: group.items.map((item) => ({
      options: item.alternatives.map((alternative) => ({
        listings: alternative.courses.map((course) => course.listing),
        title: alternative.title,
      })),
    })),
    ranges: group.ranges.map((range) => ({
      subject: range.subject,
      first: range.firstNumber,
      last: range.lastNumber,
    })),
  };
}

const linkKinds: Readonly<Record<LeadKind, LinkKind | undefined>> = {
  [LeadKind.UNSPECIFIED]: undefined,
  [LeadKind.REQUIRED]: "required",
  [LeadKind.ONE_OF]: "one-of",
  [LeadKind.CONCURRENT]: "concurrent",
};

/** A program's page, from `ShowProgramPage`; undefined without a program. */
export function majorViewFromWire(
  response: ShowProgramPageResponse,
): MajorView | undefined {
  const program = response.program;
  if (program === undefined) {
    return undefined;
  }
  const courses = new Map<string, MajorCourse>(
    response.courses.map((card) => [
      card.listing,
      {
        listing: card.listing,
        course:
          card.course === undefined ? undefined : courseFromWire(card.course),
        grades: gpaGradesFromWire(card.grades),
      },
    ]),
  );
  const links: CourseLink[] = response.links.flatMap((link) => {
    const kind = linkKinds[link.kind];
    return kind === undefined
      ? []
      : [
          {
            courseId: idOf(link.course),
            earlierId: idOf(link.earlierCourse),
            kind,
          },
        ];
  });
  const source = program.source;
  return {
    slug: idOf(program.name),
    name: majorName(program.displayName, program.qualifier),
    degree: program.degree,
    school: majorSchool("", program.qualifier, {
      academicYear: source?.academicYear ?? "",
      page: source !== undefined && source.page > 0 ? source.page : undefined,
    }),
    isMajor: program.kind === Program_Kind.MAJOR,
    found: program.found,
    citation:
      source === undefined || source.url === ""
        ? undefined
        : {
            academicYear: source.academicYear,
            pdfUrl: source.url,
            archiveUrl: source.archiveUrl,
            page: source.page > 0 ? source.page : undefined,
          },
    groups: program.requirementGroups.map(groupFromWire),
    courses,
    links,
  };
}
