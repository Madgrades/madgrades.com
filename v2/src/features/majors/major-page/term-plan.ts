import type { CourseLink } from "../../../domain/program/major.ts";
import type {
  CourseEntry,
  GroupSection,
  OptionEntry,
} from "./major-sections.ts";

/** A place in the plan: a course, a choice from a group, or an elective. */
export type PlanSlot =
  | { readonly kind: "course"; readonly course: CourseEntry }
  | {
      readonly kind: "choice";
      readonly groupId: string;
      readonly heading: string;
      /** The group's options, most taken first. */
      readonly options: readonly OptionEntry[];
      /** How many of them this semester: two Pick 2 slots show as one. */
      readonly count: number;
    }
  | {
      readonly kind: "elective";
      readonly groupId: string;
      readonly heading: string;
      readonly credits: number;
      readonly count: number;
    };

/** One semester of the plan. */
export interface PlanTerm {
  readonly year: number;
  readonly season: "fall" | "spring";
  readonly slots: readonly PlanSlot[];
}

/** Fewest major courses a semester holds, so the plan reads like a real one. */
const fewestPerTerm = 3;

/** Semesters in four years, which the plan fits a major into. */
const terms4Years = 8;

/**
 * A course numbered 300 or above, which UW numbers as intermediate or
 * advanced: never in Year 1, as its requisites may be outside the major.
 */
const advanced = /\s[3-9]\d\d$/;

/** Year 2 Fall, the first semester a course numbered 300 or above goes in. */
const firstAdvancedTerm = 2;

/** A semester past any real plan, where the rest go in at once. */
const guardTerm = 40;

/** One way to meet a slot: the course IDs it takes, and whether one is 300+. */
interface Way {
  readonly ids: readonly string[];
  readonly advanced: boolean;
}

/** Credits an elective slot stands for, as most UW courses carry. */
const electiveCredits = 3;

/** The slots a group adds: its fixed courses, its choices, its electives. */
function slotsOf(group: GroupSection): PlanSlot[] {
  const choice = (options: readonly OptionEntry[]): PlanSlot => ({
    kind: "choice",
    groupId: group.id,
    heading: group.heading,
    options,
    count: 1,
  });
  const rule = group.rule;
  switch (rule.kind) {
    case "all":
      // A group we joined from an alternative wrapped onto its own row is
      // most likely one choice, not every course, so it gets one slot.
      if (group.pieced) {
        return [choice(group.lines.flat())];
      }
      return group.lines.flatMap((line) => {
        const [only] = line;
        return line.length === 1 && only !== undefined
          ? only.courses.map((course): PlanSlot => ({ kind: "course", course }))
          : [choice(line)];
      });
    case "courses": {
      const options = group.lines.flat();
      return options.length === 0
        ? []
        : Array.from({ length: Math.min(rule.count, options.length) }, () =>
            choice(options),
          );
    }
    case "credits": {
      const slots: PlanSlot[] = [];
      for (let left = rule.count; left > 0; left -= electiveCredits) {
        slots.push({
          kind: "elective",
          groupId: group.id,
          heading: group.heading,
          credits: Math.min(electiveCredits, left),
          count: 1,
        });
      }
      return slots;
    }
    case "unstated":
      return [];
  }
}

/**
 * A semester's slots with the same choice or the same size of elective from
 * one group said once, with a count: "Electives: two of …", not twice.
 */
function merged(slots: readonly PlanSlot[]): PlanSlot[] {
  const out: PlanSlot[] = [];
  for (const slot of slots) {
    const index = out.findIndex(
      (other) =>
        slot.kind !== "course" &&
        other.kind === slot.kind &&
        other.groupId === slot.groupId &&
        // Two lines of one group are different choices; only the slots of
        // one Pick N share their options.
        (other.kind === "choice"
          ? slot.kind === "choice" && other.options === slot.options
          : slot.kind === "elective" && other.credits === slot.credits),
    );
    const same = out[index];
    if (same !== undefined && same.kind !== "course") {
      out[index] = { ...same, count: same.count + 1 };
    } else {
      out.push(slot);
    }
  }
  return out;
}

/**
 * The ways a slot can be met, each as the course IDs it takes. A choice
 * waits for its first option, the most taken one the plan names first, so
 * the plan never offers it before students usually can take it; an elective
 * needs any one of its courses.
 */
function waysOf(slot: PlanSlot, groups: readonly GroupSection[]): Way[] {
  const way = (courses: readonly CourseEntry[]): Way => ({
    ids: courses.flatMap((course) =>
      course.courseId === undefined ? [] : [course.courseId],
    ),
    advanced: courses.some((course) => advanced.test(course.listing)),
  });
  switch (slot.kind) {
    case "course":
      return [way([slot.course])];
    case "choice":
      return slot.options.slice(0, 1).map((option) => way(option.courses));
    case "elective":
      return (groups.find((group) => group.id === slot.groupId)?.lines ?? [])
        .flat()
        .map((option) => way(option.courses));
  }
}

/**
 * One possible plan through a major, a semester at a time from Year 1 Fall:
 * every fixed course, a slot for each choice a group asks for, and a
 * 3-credit slot per 3 credits of electives. A slot goes in the first
 * semester after the fixed courses its requisites name (any one, for "one
 * of" requisites), and a course numbered 300 or above no earlier than Year
 * 2; three a semester, or as many as fit the major in four years, fixed
 * courses and choices before electives. Courses whose
 * requisites name each other, such as MUS PERF 423 and 425, don't hold each
 * other back. Requisites on courses the plan doesn't fix are left to the
 * student, as the plan can't know which they'll pick. Empty with fewer than
 * two slots.
 */
export function termPlan(
  groups: readonly GroupSection[],
  links: readonly CourseLink[],
): readonly PlanTerm[] {
  const all = groups.flatMap(slotsOf);
  // One slot per fixed course, even when two groups name it.
  const seen = new Set<string>();
  const slots = all.filter((slot) => {
    if (slot.kind !== "course") {
      return true;
    }
    const key = slot.course.courseId ?? slot.course.listing;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
  if (slots.length < 2) {
    return [];
  }
  const fixed = new Set(
    slots.flatMap((slot) =>
      slot.kind === "course" && slot.course.courseId !== undefined
        ? [slot.course.courseId]
        : [],
    ),
  );
  // A course waits for every fixed course it requires, and for one of the
  // fixed courses it needs one of.
  const required = new Map<string, string[]>();
  const oneOf = new Map<string, string[]>();
  for (const link of links) {
    if (link.kind === "concurrent" || !fixed.has(link.earlierId)) {
      continue;
    }
    const into = link.kind === "required" ? required : oneOf;
    into.set(link.courseId, [
      ...(into.get(link.courseId) ?? []),
      link.earlierId,
    ]);
  }
  const before = (id: string) => [
    ...(required.get(id) ?? []),
    ...(oneOf.get(id) ?? []),
  ];
  const reaches = (from: string, to: string): boolean => {
    const visited = new Set<string>();
    const stack = before(from);
    for (let id = stack.pop(); id !== undefined; id = stack.pop()) {
      if (id === to) {
        return true;
      }
      if (!visited.has(id)) {
        visited.add(id);
        stack.push(...before(id));
      }
    }
    return false;
  };
  const termOf = new Map<string, number>();
  const done = (earlierId: string, id: string, term: number) => {
    const at = termOf.get(earlierId);
    return (at !== undefined && at < term) || reaches(earlierId, id);
  };
  const ready = (ways: readonly Way[], term: number) =>
    ways.length === 0 ||
    ways.some(
      (way) =>
        (!way.advanced || term >= firstAdvancedTerm) &&
        way.ids.every((id) => {
          const any = oneOf.get(id) ?? [];
          return (
            (required.get(id) ?? []).every((earlierId) =>
              done(earlierId, id, term),
            ) &&
            (any.length === 0 ||
              any.some((earlierId) => done(earlierId, id, term)))
          );
        }),
    );
  const order = [
    ...slots.filter((slot) => slot.kind !== "elective"),
    ...slots.filter((slot) => slot.kind === "elective"),
  ];
  const ways = new Map(order.map((slot) => [slot, waysOf(slot, groups)]));
  // Three a semester, or more when a major has more than 24 to fit in four
  // years. A requisite chain longer than that runs past Year 4.
  const perTerm = Math.max(
    fewestPerTerm,
    Math.ceil(order.length / terms4Years),
  );
  const terms: PlanSlot[][] = [];
  const left = new Set(order);
  for (let term = 0; left.size > 0; term++) {
    const placed: PlanSlot[] = [];
    for (const slot of order) {
      if (
        left.has(slot) &&
        // Every fixed course is placed in time, so a slot always becomes
        // ready; past the guard the rest go in at once all the same.
        (term >= guardTerm ||
          (placed.length < perTerm && ready(ways.get(slot) ?? [], term)))
      ) {
        placed.push(slot);
        left.delete(slot);
      }
    }
    for (const slot of placed) {
      if (slot.kind === "course" && slot.course.courseId !== undefined) {
        termOf.set(slot.course.courseId, term);
      }
    }
    terms.push(placed);
  }
  return terms.map((termSlots, index) => ({
    year: Math.floor(index / 2) + 1,
    season: index % 2 === 0 ? "fall" : "spring",
    slots: merged(termSlots),
  }));
}
