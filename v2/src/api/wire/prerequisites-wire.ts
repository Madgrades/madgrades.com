import type { JsonObject, JsonValue } from "@bufbuild/protobuf";
import type {
  GuideCitation,
  LaterKind,
  PrerequisitesView,
} from "../../domain/prerequisites/prerequisites-view.ts";
import {
  tickKey,
  type Condition,
  type CourseCard,
  type Requirement,
  type RequirementState,
} from "../../domain/prerequisites/requirement.ts";
import {
  LeadKind,
  type PrerequisiteCourse,
  type ShowCoursePrerequisitesPageResponse,
} from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import {
  type CatalogSource,
  CourseRequisites_ParseCoverage as Coverage,
} from "../../gen/madgrades/v2/requisites_pb.ts";
import type {
  ShowSubjectPageResponse,
  StartingCourse as WireStartingCourse,
} from "../../gen/madgrades/v2/subject_page_pb.ts";
import type {
  StartingCourse,
  WhereToStart,
} from "../../domain/prerequisites/starting-course.ts";
import { courseFromWire, gpaGradesFromWire } from "./wire-conversion.ts";

const asObject = (value: JsonValue | undefined): JsonObject | undefined =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? value
    : undefined;

const asString = (value: JsonValue | undefined): string | undefined =>
  typeof value === "string" ? value : undefined;

const strings = (value: JsonValue | undefined): readonly string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

/**
 * A condition's tick key: course-db's normalized ID when it has one, so
 * "grad/professional" and "graduate/professional" standing are one tick on
 * every page, or else its kind and words.
 */
function conditionKey(node: JsonObject, fallback: string): string {
  return strings(node.ids)[0] ?? asString(node.id) ?? fallback;
}

function conditionFrom(
  node: JsonObject,
  type: string,
): { condition: Condition; key: string } | undefined {
  switch (type) {
    case "standing": {
      const levels = strings(node.levels);
      return {
        condition: { kind: "standing", levels },
        key: conditionKey(node, `standing:${levels.join("/")}`),
      };
    }
    case "program": {
      const names = strings(node.names);
      return {
        condition: {
          kind: "program",
          verb: asString(node.verb) ?? "",
          names,
        },
        key: conditionKey(node, `program:${names.join("/")}`),
      };
    }
    case "placement": {
      const targets = strings(node.targets);
      return {
        condition: { kind: "placement", targets },
        key: conditionKey(node, `placement:${targets.join("/")}`),
      };
    }
    case "gened": {
      const code = asString(node.code) ?? "";
      return {
        condition: { kind: "gen-ed", code },
        key: conditionKey(node, `gened:${code}`),
      };
    }
    case "consent": {
      const of = asString(node.of) ?? "";
      return {
        condition: { kind: "consent", of },
        key: conditionKey(node, `consent:${of}`),
      };
    }
    case "credits": {
      const count = typeof node.count === "number" ? node.count : 0;
      const subject = asString(node.subject) ?? "";
      return {
        condition: { kind: "credits", count, subject },
        key: conditionKey(node, `credits:${String(count)}:${subject}`),
      };
    }
    case "audience": {
      const text = asString(node.text) ?? "";
      return {
        condition: { kind: "audience", text },
        key: conditionKey(node, `audience:${text}`),
      };
    }
    default:
      return undefined;
  }
}

/**
 * A requisite tree as a requirement, or undefined when any part of it
 * can't be checked: a part course-db didn't read (`unparsed`), a type this
 * site doesn't know, or a course that counts only before some semester.
 * `codeOf` gives the course code a listing names, for its tick key.
 */
export function requirementFromTree(
  tree: JsonObject,
  codeOf: (listing: string) => string | undefined,
): Requirement | undefined {
  const type = asString(tree.type);
  switch (type) {
    case "and":
    case "or":
    case "concurrent": {
      const args = Array.isArray(tree.args) ? tree.args : [];
      const parts: Requirement[] = [];
      for (const arg of args) {
        const object = asObject(arg);
        const part =
          object === undefined
            ? undefined
            : requirementFromTree(object, codeOf);
        if (part === undefined) {
          return undefined;
        }
        parts.push(part);
      }
      if (parts.length === 0) {
        return undefined;
      }
      return {
        kind: type === "or" ? "any" : "all",
        parts,
        sameTime: type === "concurrent",
      };
    }
    case "course": {
      const listing = asString(tree.code);
      if (listing === undefined || tree.before_term !== undefined) {
        return undefined;
      }
      return {
        kind: "course",
        listing,
        key: tickKey(listing, codeOf(listing)),
        sameTimeOk: tree.concurrent_ok === true,
        minGrade: asString(tree.min_grade),
      };
    }
    case undefined:
      return undefined;
    default: {
      const condition = conditionFrom(tree, type);
      return condition === undefined
        ? undefined
        : { kind: "condition", ...condition };
    }
  }
}

function cardFromWire(wire: PrerequisiteCourse): CourseCard {
  const course =
    wire.course === undefined
      ? undefined
      : { code: wire.course.code, title: wire.course.title };
  return {
    listing: wire.listing,
    course,
    grades: gpaGradesFromWire(wire.grades),
    hasPage: wire.hasPage,
    key: tickKey(wire.listing, course?.code),
  };
}

const laterKinds: Readonly<Record<LeadKind, LaterKind>> = {
  [LeadKind.UNSPECIFIED]: "one-of",
  [LeadKind.REQUIRED]: "required",
  [LeadKind.ONE_OF]: "one-of",
  [LeadKind.CONCURRENT]: "same-time",
};

/** The prerequisites page's view, or undefined without a course. */
export function prerequisitesViewFromWire(
  page: ShowCoursePrerequisitesPageResponse,
): PrerequisitesView | undefined {
  if (page.course === undefined) {
    return undefined;
  }
  const course = courseFromWire(page.course);
  const cards = new Map(
    page.courses.map((wire) => [wire.listing, cardFromWire(wire)]),
  );
  const codeOf = (listing: string) => cards.get(listing)?.course?.code;
  const requisites = page.requisites;
  const exclusions = new Set(requisites?.exclusions ?? []);
  let requirement: RequirementState = { kind: "none" };
  const coverage = requisites?.parseCoverage ?? Coverage.NONE;
  if (requisites?.tree !== undefined) {
    const named = requisites.courses
      .map((reference) => reference.listing)
      .filter((listing) => !exclusions.has(listing));
    const tree =
      coverage === Coverage.FULL
        ? requirementFromTree(requisites.tree, codeOf)
        : undefined;
    if (tree !== undefined) {
      requirement = { kind: "understood", tree };
    } else if (asString(requisites.tree.type) !== "none") {
      requirement = { kind: "unclear", named };
    }
  }
  const source = requisites?.source;
  return {
    course,
    codes: page.codes,
    key: tickKey(page.codes[0] ?? "", course.code),
    text: requisites?.text ?? "",
    requirement,
    exclusions: (requisites?.exclusions ?? []).flatMap((listing) => {
      const card = cards.get(listing);
      return card === undefined ? [] : [card];
    }),
    cards,
    later: page.laterCourses.flatMap((later) => {
      if (later.course === undefined) {
        return [];
      }
      return [
        {
          code: later.course.code,
          title: later.course.title,
          codes: later.codes,
          grades: gpaGradesFromWire(later.grades),
          kind: laterKinds[later.kind],
          requirement:
            later.parseCoverage === Coverage.FULL && later.tree !== undefined
              ? requirementFromTree(later.tree, codeOf)
              : undefined,
          key: tickKey(later.codes[0] ?? "", later.course.code),
        },
      ];
    }),
    citation: citationFromWire(source),
  };
}

function citationFromWire(
  source: CatalogSource | undefined,
): GuideCitation | undefined {
  return source === undefined || source.archiveUrl === ""
    ? undefined
    : {
        academicYear: source.academicYear,
        archiveUrl: source.archiveUrl,
        page: source.page > 0 ? source.page : undefined,
      };
}

function startingCourseFromWire(wire: WireStartingCourse): StartingCourse[] {
  if (wire.course === undefined) {
    return [];
  }
  return [
    {
      code: wire.course.code,
      title: wire.course.title,
      codes: wire.codes,
      grades: gpaGradesFromWire(wire.grades),
      requisites: wire.requisitesText,
    },
  ];
}

/**
 * A subject page response's "Where to start". An api-v2 without these lists
 * sends only `starting_courses` and `next_steps`, which hold courses that
 * need consent or a program, so those are never read and the chip is hidden.
 */
export function whereToStartFromWire(
  page: ShowSubjectPageResponse,
): WhereToStart {
  return {
    starting: page.firstCourses.flatMap(startingCourseFromWire),
    afterAnother: page.firstCoursesAfterAnother.flatMap(startingCourseFromWire),
    source: citationFromWire(page.startingCoursesSource),
  };
}
