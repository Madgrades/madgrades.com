import type { JsonObject, JsonValue } from "@bufbuild/protobuf";
import {
  laterRequirement,
  type LaterRequirement,
} from "../../domain/prerequisites/later-requirement.ts";
import type { PrerequisitesView } from "../../domain/prerequisites/prerequisites-view.ts";
import {
  keptOutKey,
  namesGraduates,
  standingCondition,
} from "../../domain/prerequisites/standing.ts";
import { eitherKey } from "../../domain/prerequisites/ticks.ts";
import {
  tickKey,
  withTickKey,
  gradeTickKey,
  type Condition,
  type CourseCard,
  type Requirement,
  type RequirementState,
} from "../../domain/prerequisites/requirement.ts";
import type {
  LaterCourse as WireLaterCourse,
  PrerequisiteCourse,
  ShowCoursePrerequisitesPageResponse,
} from "../../gen/madgrades/v2/course_prerequisites_page_pb.ts";
import {
  type CourseRequisites,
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
import {
  citationFromWire,
  guideRequisitesFromWire,
} from "./requisites-wire.ts";
import {
  courseFromWire,
  gpaGradesFromWire,
  termFromWire,
} from "./wire-conversion.ts";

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
 * A condition's tick key: course-db's normalized ID when it has one, so two
 * spellings are one tick on every page, or else its kind and words. A condition naming several ("A or
 * B") is keyed by all of them, so A alone counts for it and never the other
 * way round ({@link eitherKey}).
 */
function conditionKey(node: JsonObject, fallback: string): string {
  const ids = strings(node.ids);
  return ids.length > 0 ? eitherKey(ids) : (asString(node.id) ?? fallback);
}

/**
 * Words after the last of several programs that may hold for all of them:
 * "a Rehabilitation Psychology or Counseling Psychology graduate program".
 */
const sharedProgramWords = /\b(under)?graduate programs?$/i;

/** A program condition's tick key, joined so that no one name counts for it
 * when the names share words that a name alone leaves out. */
function programKey(node: JsonObject, names: readonly string[]): string {
  const key = conditionKey(node, `program:${names.join("/")}`);
  return names.length > 1 && sharedProgramWords.test(names.at(-1) ?? "")
    ? key.replaceAll("|", "+")
    : key;
}

/** What a requisite tree's tick keys depend on besides the tree. */
export interface TreeKeys {
  /** The course code a listing names, if we know the course. */
  readonly codeOf: (listing: string) => string | undefined;
  /** The code of the course the requisites are for. */
  readonly courseCode: string;
}

/** What the requisites around a part of a tree say about it. */
interface Surroundings {
  /** Whether it stands under "concurrent enrollment in". */
  readonly concurrent: boolean;
  /** Whether another way sets graduates a condition of their own. */
  readonly graduatesApart: boolean;
}

const childrenOf = (node: JsonObject): readonly JsonObject[] =>
  (Array.isArray(node.args) ? node.args : []).flatMap(
    (arg): readonly JsonObject[] => {
      const child = asObject(arg);
      return child === undefined ? [] : [child];
    },
  );

const takesGraduates = (node: JsonObject): boolean =>
  (asString(node.type) === "standing" &&
    namesGraduates(strings(node.levels))) ||
  childrenOf(node).some(takesGraduates);

/**
 * Whether a way asks graduates for more than their standing, such as
 * "graduate/professional standing and concurrent enrollment in HIST SCI 623".
 */
const graduatesNeedMore = (way: JsonObject): boolean =>
  asString(way.type) === "and"
    ? takesGraduates(way)
    : childrenOf(way).some(graduatesNeedMore);

function conditionFrom(
  node: JsonObject,
  type: string,
  courseCode: string,
  graduatesApart: boolean,
): { condition: Condition; key: string } | undefined {
  switch (type) {
    case "standing":
      return standingCondition(
        strings(node.levels),
        node.only === true,
        graduatesApart,
      );
    case "program": {
      const names = strings(node.names);
      return {
        condition: {
          kind: "program",
          verb: asString(node.verb) ?? "",
          names,
        },
        key: programKey(node, names),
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
        // Consent is given for one course, so it never counts for another.
        key: `${conditionKey(node, `consent:${of}`)}@${courseCode}`,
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
 * An "or" with "X, or concurrent enrollment in X" as one option: X, before
 * or in the same semester. Nested choices are flattened, since the Guide
 * repeats a whole list after "or concurrent enrollment in", and each course
 * is one option.
 */
function choice(parts: readonly Requirement[]): Requirement {
  const options: Requirement[] = [];
  for (const part of parts.flatMap((p) => (p.kind === "any" ? p.parts : [p]))) {
    const index =
      part.kind === "course"
        ? options.findIndex(
            (o) => o.kind === "course" && o.listing === part.listing,
          )
        : -1;
    const same = options[index];
    if (same?.kind !== "course" || part.kind !== "course") {
      options.push(part);
    } else if (same.timing !== part.timing) {
      options[index] = {
        ...(same.timing === "with" ? part : same),
        timing: "before-or-with",
      };
    }
  }
  const [only] = options;
  return options.length === 1 && only !== undefined
    ? only
    : { kind: "any", parts: options };
}

/** A Guide phrase that keeps students out, rather than one to meet. */
const keepsOut = /^(not open|students (may not|required)|no concurrent)/i;

/**
 * A requirement without the phrases that keep students out, which nobody
 * can "meet", and those phrases. Only what every student needs is searched:
 * the Guide never prints one as an option.
 */
function withoutRestrictions(tree: Requirement): {
  readonly tree: Requirement | undefined;
  readonly restrictions: readonly string[];
} {
  const isRestriction = (node: Requirement) =>
    node.kind === "condition" &&
    node.condition.kind === "audience" &&
    keepsOut.test(node.condition.text);
  const parts = tree.kind === "all" ? tree.parts : [tree];
  const kept = parts.filter((part) => !isRestriction(part));
  const [only] = kept;
  return {
    tree:
      kept.length === parts.length
        ? tree
        : kept.length > 1
          ? { kind: "all", parts: kept }
          : only,
    restrictions: parts.flatMap((part) =>
      isRestriction(part) &&
      part.kind === "condition" &&
      part.condition.kind === "audience"
        ? [part.condition.text]
        : [],
    ),
  };
}

/**
 * The Guide's "not open to students with credit for" words when the listings
 * alone would keep out students it may let in: credit that counts only before
 * some semester or for one topic, or for "X and Y", which the data stores
 * like "X or Y".
 */
function limitedExclusion(text: string): string | undefined {
  const words = /not open to students? with credit for .*$/i.exec(text)?.[0];
  return words !== undefined &&
    (/\b(prior to|topic)\b/i.test(words) || /^[^.;]*\band\b/i.test(words))
    ? words
    : undefined;
}

/**
 * A requisite tree as a requirement, or undefined when any part of it
 * can't be checked: a part course-db didn't read (`unparsed`), a type this
 * site doesn't know, or a course that counts only before some semester.
 */
export function requirementFromTree(
  tree: JsonObject,
  keys: TreeKeys,
  around: Surroundings = { concurrent: false, graduatesApart: false },
): Requirement | undefined {
  const type = asString(tree.type);
  switch (type) {
    case "and":
    case "or":
    case "concurrent": {
      const args = Array.isArray(tree.args) ? tree.args : [];
      const parts: Requirement[] = [];
      for (const [index, arg] of args.entries()) {
        const object = asObject(arg);
        const part =
          object === undefined
            ? undefined
            : requirementFromTree(object, keys, {
                concurrent: around.concurrent || type === "concurrent",
                graduatesApart:
                  around.graduatesApart ||
                  (type === "or" &&
                    args.some(
                      (other, at) =>
                        at !== index &&
                        graduatesNeedMore(asObject(other) ?? {}),
                    )),
              });
        if (part === undefined) {
          return undefined;
        }
        parts.push(part);
      }
      if (parts.length === 0) {
        return undefined;
      }
      const [only] = parts;
      return parts.length === 1 && only !== undefined
        ? only
        : type === "or"
          ? choice(parts)
          : { kind: "all", parts };
    }
    case "course": {
      const listing = asString(tree.code);
      if (listing === undefined || tree.before_term !== undefined) {
        return undefined;
      }
      const course = tickKey(listing, keys.codeOf(listing));
      const minGrade = asString(tree.min_grade);
      const key =
        minGrade === undefined ? course : gradeTickKey(course, minGrade);
      return {
        kind: "course",
        listing,
        key: around.concurrent ? withTickKey(key) : key,
        timing: around.concurrent
          ? "with"
          : tree.concurrent_ok === true
            ? "before-or-with"
            : "before",
        minGrade,
      };
    }
    case undefined:
      return undefined;
    default: {
      const condition = conditionFrom(
        tree,
        type,
        keys.courseCode,
        around.graduatesApart,
      );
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
    requisitesText:
      wire.requisitesText === "" ? undefined : wire.requisitesText,
  };
}

/** A course's requisites read into what the page can check and say. */
interface ReadRequisites {
  readonly requirement: RequirementState;
  readonly restrictions: readonly string[];
  /** Whether credit for an excluded listing keeps every student out. */
  readonly excludes: boolean;
}

function readRequisites(
  requisites: CourseRequisites,
  keys: TreeKeys,
): ReadRequisites {
  const { parseCoverage, text, tree } = requisites;
  const limited = limitedExclusion(text);
  const read =
    parseCoverage === Coverage.FULL && tree !== undefined
      ? requirementFromTree(tree, keys)
      : undefined;
  const kept = read === undefined ? undefined : withoutRestrictions(read);
  const requirement: RequirementState =
    kept?.tree !== undefined
      ? { kind: "understood", tree: kept.tree }
      : text === ""
        ? { kind: "unknown" }
        : parseCoverage === Coverage.NONE || kept !== undefined
          ? { kind: "none" }
          : { kind: "unclear" };
  return {
    requirement,
    restrictions: [
      ...(limited === undefined ? [] : [limited]),
      // The tree holds the quoted words too.
      ...(kept?.restrictions ?? []).filter(
        (words) => limited?.includes(words) !== true,
      ),
    ],
    excludes: limited === undefined,
  };
}

function laterRequirementFromWire(
  later: WireLaterCourse,
  keys: TreeKeys,
  courseKey: string,
): LaterRequirement {
  const text = later.requisitesText === "" ? undefined : later.requisitesText;
  const read =
    later.parseCoverage === Coverage.FULL && later.tree !== undefined
      ? requirementFromTree(later.tree, keys)
      : undefined;
  // A line about what else is needed can't also say who is kept out.
  const plain =
    read !== undefined &&
    later.exclusions.length === 0 &&
    withoutRestrictions(read).restrictions.length === 0;
  return laterRequirement(plain ? read : undefined, text, courseKey);
}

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
  // Later courses name this one, which may have no card.
  const codeOf = (listing: string) =>
    cards.get(listing)?.course?.code ??
    (page.codes.includes(listing) ? course.code : undefined);
  const key = tickKey(page.codes[0] ?? "", course.code);
  const { requisites } = page;
  const read: ReadRequisites =
    requisites === undefined
      ? { requirement: { kind: "unknown" }, restrictions: [], excludes: false }
      : readRequisites(requisites, { codeOf, courseCode: course.code });
  return {
    course,
    codes: page.codes,
    key,
    guide: guideRequisitesFromWire(requisites),
    requirement: read.requirement,
    restrictions: read.restrictions,
    keptOut: read.restrictions.flatMap((words) => keptOutKey(words) ?? []),
    exclusions: (read.excludes ? (requisites?.exclusions ?? []) : []).flatMap(
      (listing) => {
        const card = cards.get(listing);
        return card === undefined ? [] : [card];
      },
    ),
    cards,
    later: page.laterCourses.flatMap((later) => {
      if (later.course === undefined) {
        return [];
      }
      const { code, title } = later.course;
      return [
        {
          code,
          title,
          codes: later.codes,
          grades: gpaGradesFromWire(later.grades),
          requirement: laterRequirementFromWire(
            later,
            { codeOf, courseCode: code },
            key,
          ),
          lastTerm:
            later.lastTerm === undefined
              ? undefined
              : termFromWire(later.lastTerm),
          key: tickKey(later.codes[0] ?? "", code),
        },
      ];
    }),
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
    afterAnother: page.gatedFirstCourses.flatMap(startingCourseFromWire),
    laterSemesters: page.hasLaterLanguageSemesters,
    source: citationFromWire(page.startingCoursesSource),
  };
}
