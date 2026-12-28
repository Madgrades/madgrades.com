import {
  Program_Kind,
  type Program,
  type RequirementGroup as WireGroup,
} from "../../gen/madgrades/v2/program_pb.ts";
import type { ShowProgramPageResponse } from "../../gen/madgrades/v2/program_page_pb.ts";
import type { SearchPagePrograms } from "../../gen/madgrades/v2/search_page_pb.ts";
import type {
  CreditSpan,
  GroupRule,
  MajorCourse,
  MajorMatches,
  MajorOption,
  MajorSummary,
  MajorView,
  RequirementGroup,
} from "../../domain/program/major.ts";
import {
  catalogNotes,
  closingLast,
  honorsSections,
  nextProgramPage,
  type CatalogNotes,
} from "../../domain/program/catalog-notes.ts";
import { majorName, majorSchool } from "../../domain/program/school.ts";
import {
  courseFromWire,
  gpaGradesFromWire,
  idOf,
  termFromWire,
} from "./wire-conversion.ts";

const pageOf = (program: Program): number | undefined =>
  program.source !== undefined && program.source.page > 0
    ? program.source.page
    : undefined;

const notesOf = (program: Program): CatalogNotes =>
  catalogNotes(program.source?.edition ?? "", idOf(program.name));

/** A major on the list, from `ListPrograms`. */
export function majorSummaryFromWire(program: Program): MajorSummary {
  const page = pageOf(program);
  return {
    slug: idOf(program.name),
    name: majorName(program.displayName, program.qualifier),
    degree: program.degree,
    school: majorSchool("", program.qualifier, {
      academicYear: program.source?.academicYear ?? "",
      page,
    }),
    page,
    notes: notesOf(program),
  };
}

function optionFromWire(program: Program): MajorOption {
  return {
    name:
      program.optionTitle === "" ? program.displayName : program.optionTitle,
    page: pageOf(program),
    notes: notesOf(program),
  };
}

/**
 * The majors among the programs a search's words name, as /majors lists
 * them (the site has pages for majors only), or undefined when there are
 * none. Those the Guide says are closing come after the others. They lead
 * only when the API's first program is a major the site shows, since the
 * lead is about that program.
 */
export function majorMatchesFromWire(
  programs: SearchPagePrograms | undefined,
): MajorMatches | undefined {
  const shown = (programs?.programs ?? []).filter(
    (program) => program.kind === Program_Kind.MAJOR,
  );
  if (programs === undefined || shown.length === 0) {
    return undefined;
  }
  const majors = shown.map(majorSummaryFromWire);
  return {
    majors: closingLast(majors),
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

function creditsFromWire(group: WireGroup): CreditSpan | undefined {
  const min = group.creditsMin ?? group.creditsMax;
  const max = group.creditsMax ?? min;
  // "0-3" credits is a list nobody has to take from; 0 alone says nothing.
  return min === undefined || max === undefined || max === 0
    ? undefined
    : { min, max };
}

function groupFromWire(group: WireGroup): RequirementGroup {
  return {
    number: group.number,
    section: group.section,
    label: group.label,
    rule: ruleFromWire(group),
    credits: creditsFromWire(group),
    lines: group.items.map((item) => ({
      ownCredits: item.alternatives.some(
        (alternative) => alternative.creditsMin !== undefined,
      ),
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
        titles: card.course?.titles ?? [],
        inCatalog: card.hasPage,
        lastTerm:
          card.lastTerm === undefined ? undefined : termFromWire(card.lastTerm),
      },
    ]),
  );
  const source = program.source;
  const page = pageOf(program);
  const edition = source?.edition ?? "";
  const next = nextProgramPage(edition, idOf(program.name)) ?? Infinity;
  const honors = honorsSections(edition, idOf(program.name));
  return {
    slug: idOf(program.name),
    name: majorName(program.displayName, program.qualifier),
    degree: program.degree,
    school: majorSchool("", program.qualifier, {
      academicYear: source?.academicYear ?? "",
      page,
    }),
    isMajor: program.kind === Program_Kind.MAJOR,
    found: program.found,
    citation:
      source === undefined || source.archiveUrl === ""
        ? undefined
        : {
            academicYear: source.academicYear,
            archiveUrl: source.archiveUrl,
            page,
          },
    notes: notesOf(program),
    options: response.options.map(optionFromWire),
    groups: program.requirementGroups
      .filter(
        (group) =>
          (group.source?.page ?? 0) < next && !honors.includes(group.section),
      )
      .map(groupFromWire),
    courses,
  };
}
